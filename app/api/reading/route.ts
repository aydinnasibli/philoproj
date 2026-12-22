import { auth } from "@clerk/nextjs/server";
import { captureServerError } from "@/lib/posthog-server";
import { checkRateLimit, MINUTE, RateLimitError } from "@/lib/rateLimit";
import { pullReading, pushReading, syncSchema } from "@/lib/reading-sync";

const MAX_BYTES = 1_500_000;

/**
 * Keeps a signed-in reader's places, highlights and shelf level between browsers. A route rather than a server
 * action, so the last push can still go out (fetch keepalive) while the tab is closing.
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    await checkRateLimit(`${userId}:reading`, 60, MINUTE, { failOpen: true });
  } catch (err) {
    if (err instanceof RateLimitError) return Response.json({ error: err.message }, { status: 429 });
    throw err;
  }

  const body = await req.text();
  if (body.length > MAX_BYTES) return Response.json({ error: "Too large" }, { status: 413 });
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const input = syncSchema.safeParse(json);
  if (!input.success) return Response.json({ error: "Invalid reading data" }, { status: 400 });

  try {
    await pushReading(userId, input.data);
    return Response.json(input.data.pull ? await pullReading(userId) : { ok: true });
  } catch (err) {
    await captureServerError(err, { context: "reading sync" });
    return Response.json({ error: "Could not sync" }, { status: 500 });
  }
}
