import { auth } from "@clerk/nextjs/server";
import { and, desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { db, t } from "@/db";
import { checkRateLimit, clientIp, DAY, HOUR, RateLimitError } from "@/lib/rateLimit";
import { getPhilosopherBySlug } from "@/lib/content";
import { isLiving } from "@/lib/thinker-names";
import { captureServerError } from "@/lib/posthog-server";
import { isUuid } from "@/lib/server-utils";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string };

export const maxDuration = 60;

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const MAX_MESSAGES = 50;
/** Earlier turns re-sent with each message are cut to this many characters (newest kept), so a long
 *  conversation can't make every reply cost many times more. About 4k tokens. */
const MAX_HISTORY_CHARS = 16_000;

/* What one person, one network and the whole site may spend on OpenAI. The per-network cap catches one
 * person with many accounts; the site-wide cap bounds the bill whatever happens. */
const PER_USER_HOUR = 20;
const PER_USER_DAY = 60;
const PER_IP_DAY = 150;
const SITE_DAY = 3000;
const MAX_CONTENT_LENGTH = 4000;

function buildSystemPrompt(p: {
  name: string;
  coreBranch: string;
  birthYear: number;
  deathYear: number;
  fullBiography: string;
  keyTakeaways: string[];
  importantWorks: { title: string; year: number; synopsis: string }[];
  hookQuote: string;
}): string {
  const works = p.importantWorks
    .map((w) => (w.year ? `${w.title} (${w.year})` : w.title))
    .join(", ");
  const ideas = p.keyTakeaways.join("; ");

  return `You are ${p.name}, the ${p.coreBranch} philosopher (${p.birthYear}-${p.deathYear}). ${p.fullBiography}. Your key ideas: ${ideas}. Your works: ${works}. Your signature: '${p.hookQuote}'. Respond fully in character as this philosopher would. Engage thoughtfully with the user's questions. Reference your actual works and ideas when relevant. Stay historically accurate. Keep responses concise (2-3 paragraphs max).`;
}

/**
 * Reasoning models (gpt-5*, o-series) only accept the default temperature, and their
 * hidden reasoning tokens count toward the output limit — so they get a low reasoning
 * effort and a larger budget. Classic chat models keep a warmer temperature.
 */
function modelParams(model: string): Record<string, unknown> {
  const isReasoning = /^(gpt-5|o\d)/i.test(model);
  return isReasoning
    ? { reasoning_effort: "low", max_completion_tokens: 4000 }
    : { temperature: 0.8, max_completion_tokens: 1024 };
}

const json = (body: unknown, status: number, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...extra } });

/** Runs the checks in order; a reached limit becomes a 429, an unavailable limiter a 503 (fail closed). */
async function checkLimits(checks: (() => Promise<unknown>)[]): Promise<Response | null> {
  for (const check of checks) {
    try {
      await check();
    } catch (err) {
      if (err instanceof RateLimitError) {
        const retryAfter = Math.max(1, Math.ceil((err.reset - Date.now()) / 1000));
        return json({ error: err.message }, 429, { "Retry-After": String(retryAfter) });
      }
      return json({ error: "The dialogue is unavailable for a moment. Please try again shortly." }, 503);
    }
  }
  return null;
}

export async function POST(req: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const limited = await checkLimits([
    () => checkRateLimit(`${userId}:dialogue`, PER_USER_HOUR, HOUR, {
      message: `You can send ${PER_USER_HOUR} messages an hour. Please wait a little and try again.`,
    }),
    () => checkRateLimit(`${userId}:dialogue:day`, PER_USER_DAY, DAY, {
      message: `You have reached today's ${PER_USER_DAY} messages. The philosophers will be here tomorrow.`,
    }),
  ]);
  if (limited) return limited;

  let body: { philosopherSlug: string; content: string; conversationId: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { philosopherSlug, content, conversationId } = body;

  if (!philosopherSlug || typeof philosopherSlug !== "string") {
    return new Response(JSON.stringify({ error: "Missing philosopherSlug" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!content || typeof content !== "string") {
    return new Response(JSON.stringify({ error: "Invalid content" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (content.length > MAX_CONTENT_LENGTH) {
    return new Response(JSON.stringify({ error: "Message too long" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!isUuid(conversationId)) {
    return new Response(JSON.stringify({ error: "Invalid conversationId" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const [conversation] = await db
    .select({ id: t.conversations.id })
    .from(t.conversations)
    .where(and(eq(t.conversations.id, conversationId), eq(t.conversations.userId, userId)))
    .limit(1);
  if (!conversation) {
    return new Response(JSON.stringify({ error: "Conversation not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  const recent = await db
    .select({ role: t.conversationMessages.role, content: t.conversationMessages.content })
    .from(t.conversationMessages)
    .where(eq(t.conversationMessages.conversationId, conversationId))
    .orderBy(desc(t.conversationMessages.id))
    .limit(MAX_MESSAGES);
  const history: ChatMessage[] = [];
  let historyChars = 0;
  for (const m of recent) {
    historyChars += m.content.length;
    if (historyChars > MAX_HISTORY_CHARS) break;
    history.unshift(m);
  }

  const messages: ChatMessage[] = [...history, { role: "user", content }];

  const philosopher = await getPhilosopherBySlug(philosopherSlug);
  if (!philosopher || isLiving(philosopher)) {
    return new Response(JSON.stringify({ error: "Philosopher not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Checked last, after the request is known to be valid, so malformed requests can't use up the
  // network's or the site's allowance.
  const ip = await clientIp();
  const siteLimited = await checkLimits([
    ...(ip
      ? [() => checkRateLimit(`ip:${ip}:dialogue:day`, PER_IP_DAY, DAY, {
          message: "Too many messages from your network today. Please try again tomorrow.",
        })]
      : []),
    () => checkRateLimit("site:dialogue:day", SITE_DAY, DAY, {
      message: "The dialogue has reached its limit for today. Please come back tomorrow.",
    }),
  ]);
  if (siteLimited) return siteLimited;

  const systemPrompt = buildSystemPrompt(philosopher);
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "OpenAI API key not configured" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }

  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";

  // Save the user's message first so it survives a failed or interrupted reply.
  await db.batch([
    db.insert(t.conversationMessages).values({ conversationId, role: "user", content }),
    db.update(t.conversations).set({ updatedAt: new Date() }).where(eq(t.conversations.id, conversationId)),
  ]);

  const openaiMessages = [
    { role: "system" as const, content: systemPrompt },
    ...messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  let openaiRes: Response;
  try {
    openaiRes = await fetch(OPENAI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: openaiMessages,
        stream: true,
        ...modelParams(model),
      }),
      // Bound the request so a hung upstream doesn't hold the function open for
      // the full maxDuration. Responses are short, so 45s is generous headroom.
      // Also stop when the visitor leaves (closes the tab / navigates away).
      signal: AbortSignal.any([req.signal, AbortSignal.timeout(45_000)]),
    });
  } catch {
    return new Response(JSON.stringify({ error: "Failed to connect to OpenAI" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!openaiRes.ok) {
    const errorText = await openaiRes.text().catch(() => "Unknown error");
    await captureServerError(new Error(`OpenAI ${openaiRes.status}: ${errorText}`), { route: "dialogue", model }, userId);
    return new Response(
      JSON.stringify({ error: "The philosopher is momentarily unavailable. Please try again." }),
      { status: 502, headers: { "Content-Type": "application/json" } }
    );
  }

  const openaiBody = openaiRes.body;
  if (!openaiBody) {
    return new Response(JSON.stringify({ error: "No response body from OpenAI" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  let fullContent = "";
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = openaiBody.getReader();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === "data: [DONE]") {
              if (trimmed === "data: [DONE]") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
              }
              continue;
            }
            if (!trimmed.startsWith("data: ")) continue;

            const json = trimmed.slice(6);
            try {
              const parsed = JSON.parse(json);
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                fullContent += delta;
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: delta })}\n\n`));
              }
            } catch {
              // skip malformed JSON chunks
            }
          }
        }

        // Process any remaining buffer
        if (buffer.trim()) {
          const trimmed = buffer.trim();
          if (trimmed === "data: [DONE]") {
            controller.enqueue(encoder.encode("data: [DONE]\n\n"));
          } else if (trimmed.startsWith("data: ")) {
            try {
              const parsed = JSON.parse(trimmed.slice(6));
              const delta = parsed.choices?.[0]?.delta?.content;
              if (delta) {
                fullContent += delta;
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: delta })}\n\n`));
              }
            } catch {
              // skip
            }
          }
        }
      } catch (err) {
        controller.error(err);
        return;
      } finally {
        reader.releaseLock();
      }

      // Save the reply after the stream completes.
      if (fullContent) {
        try {
          await db.batch([
            db.insert(t.conversationMessages).values({ conversationId, role: "assistant", content: fullContent }),
            db.update(t.conversations).set({ updatedAt: new Date() }).where(eq(t.conversations.id, conversationId)),
          ]);
        } catch (err) {
          // DB save failure should not break the stream, but record it
          await captureServerError(err, { route: "dialogue", step: "save reply" }, userId);
        }
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
