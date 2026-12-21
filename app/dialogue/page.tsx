import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getConversations } from "./actions";
import { getPhilosophersAlpha } from "@/lib/content";
import { isLiving } from "@/lib/thinker-names";
import DialogueClient from "@/components/dialogue/DialogueClient";

export const metadata: Metadata = {
  title: "Dialogue",
  description: "Converse with history's greatest philosophers — powered by AI.",
  robots: { index: false, follow: false },
};

export default async function DialoguePage({ searchParams }: { searchParams: Promise<{ with?: string | string[]; q?: string | string[] }> }) {
  const [{ isAuthenticated }, query] = await Promise.all([auth(), searchParams]);
  // /dialogue?with=<slug> (from a thinker page) opens a new dialogue with that thinker.
  const startWith = typeof query.with === "string" ? query.with : undefined;
  // …and &q=<question> (the thinker page's "Ask" box) puts that question in the input, unsent.
  const startQuestion = typeof query.q === "string" ? query.q.slice(0, 500) : undefined;

  if (!isAuthenticated) {
    return (
      <DialogueClient
        isAuthenticated={false}
        initialConversations={[]}
        philosophers={[]}
      />
    );
  }

  const [conversations, philosophers] = await Promise.all([
    getConversations(),
    getPhilosophersAlpha(),
  ]);

  return (
    <DialogueClient
      isAuthenticated
      initialConversations={conversations}
      philosophers={philosophers.filter((p) => !isLiving(p))}
      startWith={startWith}
      startQuestion={startQuestion}
    />
  );
}
