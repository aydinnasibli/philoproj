import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getCustomTags, listNotes } from "./actions";
import { getPhilosophersAlpha } from "@/lib/content";
import { lastName } from "@/lib/thinker-names";
import { lifeYears } from "@/components/home/parts";
import MyNotesClient from "@/components/my-notes/MyNotesClient";
import type { NoteThinker } from "@/components/my-notes/types";

export const metadata: Metadata = {
  title: "My Notes",
  description: "Your notes, filed under the thinkers they are about.",
  robots: { index: false, follow: false },
};

const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function MyNotesPage({ searchParams }: {
  searchParams: Promise<{ note?: string | string[]; about?: string | string[]; new?: string | string[] }>;
}) {
  const [{ isAuthenticated }, query] = await Promise.all([auth(), searchParams]);

  if (!isAuthenticated) {
    return <MyNotesClient isAuthenticated={false} initialNotes={[]} thinkerList={[]} customTags={[]} initialNoteId={null} startDraft={null} />;
  }

  const [notes, customTags, people] = await Promise.all([listNotes(), getCustomTags(), getPhilosophersAlpha()]);
  const thinkerList: NoteThinker[] = people.map((p) => ({
    slug: p.slug,
    name: p.name,
    call: lastName(p),
    years: lifeYears(p.birthYear, p.deathYear, p.circa),
    avatarUrl: p.avatarUrl,
    quote: p.hookQuote,
  }));

  // /my-notes?about=<slug> (a thinker's "Add a note") opens a new note filed under them;
  // ?new=<title> is the older link, which only set the title.
  const about = one(query.about);
  const title = one(query.new).trim().slice(0, 200);
  const startDraft = thinkerList.some((t) => t.slug === about)
    ? { title: "", body: "", thinker: about }
    : title
      ? { title, body: "", thinker: null }
      : null;
  const noteId = one(query.note);

  return (
    <MyNotesClient
      isAuthenticated
      initialNotes={notes}
      thinkerList={thinkerList}
      customTags={customTags}
      initialNoteId={notes.some((n) => n.id === noteId) ? noteId : null}
      startDraft={startDraft}
    />
  );
}
