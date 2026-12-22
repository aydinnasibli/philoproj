"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { LibraryBook } from "@/lib/types";
import type { Suggestion } from "@/lib/suggest";
import { bookProgress, readChapters, readDone, readPlace, readShelf, readingSnapshot, subscribePlace, type ReadingPlace } from "./reading-place";

type Named = { slug: string; thinker: { slug: string } };
/** Two thinkers can have a book of the same name, so the slug alone is not enough. */
export const bookId = (b: Named) => `${b.thinker.slug}/${b.slug}`;

export type BookState = { place: ReadingPlace | null; progress: number; chaptersRead: number; saved: boolean; savedAt: number; doneAt: number; finished: boolean };

/** Everything this browser keeps about reading, as one string: "" on the server and until hydrated. */
export const useReadingSnapshot = () => useSyncExternalStore(subscribePlace, readingSnapshot, () => "");

function stateOf(b: Pick<LibraryBook, "slug" | "thinker" | "chapterWords" | "startPosition">): BookState {
  const saved = readPlace(b.thinker.slug, b.slug);
  const place = saved && saved.position >= 1 && saved.position <= b.chapterWords.length ? saved : null;
  const progress = bookProgress(place, b.chapterWords, b.startPosition);
  const doneAt = readDone(b.thinker.slug, b.slug);
  const shelf = readShelf(b.thinker.slug, b.slug);
  return {
    place,
    progress,
    chaptersRead: readChapters(b.thinker.slug, b.slug).length,
    saved: shelf.saved,
    savedAt: shelf.at,
    doneAt,
    finished: doneAt > 0 || progress >= 0.995,
  };
}

/** Where the reader is with each book, by bookId. */
export function useReading(books: LibraryBook[]): Map<string, BookState> {
  const snap = useReadingSnapshot();
  return useMemo(() => new Map(snap ? books.map((b) => [bookId(b), stateOf(b)]) : []), [snap, books]);
}

/** The suggestions not started yet, one per thinker. */
export function fresh(list: Suggestion[], count: number): Suggestion[] {
  const seen = new Set<string>();
  return list
    .filter((s) => {
      if (seen.has(s.thinker.slug) || readPlace(s.thinker.slug, s.slug) || readDone(s.thinker.slug, s.slug)) return false;
      seen.add(s.thinker.slug);
      return true;
    })
    .slice(0, count);
}
