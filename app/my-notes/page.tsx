import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { getNotes, getPrefs } from "./actions";
import MyNotesClient from "@/components/my-notes/MyNotesClient";

export const metadata: Metadata = {
  title: "My Notes",
  description: "Your personal philosophical journal.",
  robots: { index: false, follow: false },
};

export default async function MyNotesPage({ searchParams }: { searchParams: Promise<{ new?: string | string[] }> }) {
  const [{ isAuthenticated }, query] = await Promise.all([auth(), searchParams]);

  if (!isAuthenticated) {
    return <MyNotesClient isAuthenticated={false} initialNotes={[]} initialCursor={null} initialPrefs={null} />;
  }

  // /my-notes?new=<title> (from a thinker page) opens a new note with that title.
  const newTitle = typeof query.new === "string" ? query.new.trim().slice(0, 200) : "";
  const prefs = await getPrefs();
  const { notes, nextCursor } = await getNotes(undefined, prefs.sort);
  return (
    <MyNotesClient
      isAuthenticated
      initialNotes={notes}
      initialCursor={nextCursor}
      initialPrefs={prefs}
      newNoteTitle={newTitle || undefined}
    />
  );
}
