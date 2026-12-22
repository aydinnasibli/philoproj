import "server-only";
import { and, count, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import type { SyncState } from "@/components/reader/reading-place";

/* The account's side of a reader's places, highlights, shelf and settings. The browser keeps its own copy
 * (components/reader/reading-place.ts); here two copies are merged, newest first. */

/** Bounds what one account can store. */
const MAX_HIGHLIGHTS = 5000;
const MAX_BOOKS = 1000;

const slug = z.string().regex(/^[a-z0-9-]{1,120}$/);
const at = z.number().nonnegative().max(8.64e15);
const index = z.number().int().min(0).max(1_000_000);

export const syncSchema = z.object({
  books: z
    .array(
      z.object({
        thinker: slug,
        book: slug,
        place: z.object({ position: index.min(1), title: z.string().max(500), progress: z.number().min(0).max(1), at }).nullable(),
        chapters: z.array(index).max(2000),
        shelf: z.object({ saved: z.boolean(), at }),
        finishedAt: at,
      }),
    )
    .max(200),
  highlights: z
    .array(
      z.object({
        id: z.string().min(1).max(320),
        thinker: slug,
        book: slug,
        position: index,
        block: index,
        start: index,
        end: index,
        text: z.string().max(1000),
        note: z.boolean(),
        at,
        deleted: z.boolean(),
      }),
    )
    .max(500),
  prefs: z.object({ value: z.record(z.string().max(20), z.union([z.string().max(20), z.number()])), at }).nullable(),
  /** Thinkers opened in this browser before signing in. */
  thinkers: z.array(slug).max(200),
  /** Send back everything the account holds. */
  pull: z.boolean(),
});
type SyncInput = z.infer<typeof syncSchema>;

const uniqueBy = <T,>(list: T[], id: (v: T) => string) => [...new Map(list.map((v) => [id(v), v])).values()];

export async function pushReading(userId: string, input: SyncInput): Promise<void> {
  const now = Date.now();
  // A device whose clock runs ahead would otherwise win every merge from then on.
  const date = (ms: number) => (ms > 0 ? new Date(Math.min(ms, now)) : null);

  const books = uniqueBy(input.books, (b) => `${b.thinker}/${b.book}`);
  if (books.length) {
    const [{ n }] = await db.select({ n: count() }).from(t.readerBooks).where(eq(t.readerBooks.userId, userId));
    if (n < MAX_BOOKS) {
      const newer = sql`excluded.place_at > coalesce(${t.readerBooks.placeAt}, '-infinity')`;
      const shelved = sql`excluded.saved_at > coalesce(${t.readerBooks.savedAt}, '-infinity')`;
      await db
        .insert(t.readerBooks)
        .values(
          books.map((b) => ({
            userId,
            thinker: b.thinker,
            book: b.book,
            position: b.place?.position ?? 0,
            chapterTitle: b.place?.title ?? "",
            progress: b.place?.progress ?? 0,
            placeAt: b.place ? date(b.place.at) : null,
            chaptersRead: [...new Set(b.chapters)],
            saved: b.shelf.saved,
            savedAt: date(b.shelf.at),
            finishedAt: date(b.finishedAt),
          })),
        )
        .onConflictDoUpdate({
          target: [t.readerBooks.userId, t.readerBooks.thinker, t.readerBooks.book],
          set: {
            position: sql`case when ${newer} then excluded.position else ${t.readerBooks.position} end`,
            chapterTitle: sql`case when ${newer} then excluded.chapter_title else ${t.readerBooks.chapterTitle} end`,
            progress: sql`case when ${newer} then excluded.progress else ${t.readerBooks.progress} end`,
            // greatest and least skip nulls.
            placeAt: sql`greatest(${t.readerBooks.placeAt}, excluded.place_at)`,
            chaptersRead: sql`(select coalesce(jsonb_agg(distinct c), '[]'::jsonb) from jsonb_array_elements(${t.readerBooks.chaptersRead} || excluded.chapters_read) c)`,
            saved: sql`case when ${shelved} then excluded.saved else ${t.readerBooks.saved} end`,
            savedAt: sql`greatest(${t.readerBooks.savedAt}, excluded.saved_at)`,
            finishedAt: sql`least(${t.readerBooks.finishedAt}, excluded.finished_at)`,
          },
        });
    }
  }

  const highlights = uniqueBy(input.highlights, (h) => h.id);
  const removed = highlights.filter((h) => h.deleted).map((h) => h.id);
  const kept = highlights.filter((h) => !h.deleted);
  if (removed.length) {
    await db
      .update(t.readerHighlights)
      .set({ deletedAt: new Date(), text: "" })
      .where(and(eq(t.readerHighlights.userId, userId), inArray(t.readerHighlights.id, removed), isNull(t.readerHighlights.deletedAt)));
  }
  if (kept.length) {
    const [{ n }] = await db.select({ n: count() }).from(t.readerHighlights).where(eq(t.readerHighlights.userId, userId));
    if (n < MAX_HIGHLIGHTS) {
      await db
        .insert(t.readerHighlights)
        .values(
          kept.map((h) => ({
            userId,
            id: h.id,
            thinker: h.thinker,
            book: h.book,
            position: h.position,
            block: h.block,
            rangeStart: h.start,
            rangeEnd: h.end,
            text: h.text,
            note: h.note,
            createdAt: date(h.at) ?? new Date(),
          })),
        )
        // The words and their place never change; one removed elsewhere stays removed.
        .onConflictDoUpdate({
          target: [t.readerHighlights.userId, t.readerHighlights.id],
          set: { note: sql`excluded.note` },
          setWhere: isNull(t.readerHighlights.deletedAt),
        });
    }
  }

  if (input.prefs) {
    const readerAt = date(input.prefs.at) ?? new Date();
    await db
      .insert(t.userPrefs)
      .values({ userId, reader: input.prefs.value, readerAt })
      .onConflictDoUpdate({
        target: t.userPrefs.userId,
        set: { reader: sql`excluded.reader`, readerAt: sql`excluded.reader_at` },
        setWhere: sql`excluded.reader_at > coalesce(${t.userPrefs.readerAt}, '-infinity')`,
      });
  }

  if (input.thinkers.length) {
    const people = await db.select({ id: t.philosophers.id }).from(t.philosophers).where(inArray(t.philosophers.slug, input.thinkers));
    if (people.length) {
      await db
        .insert(t.philosopherViews)
        .values(people.map((p) => ({ userId, philosopherId: p.id })))
        .onConflictDoNothing();
    }
  }
}

export async function pullReading(userId: string): Promise<SyncState> {
  const [books, highlights, prefs] = await Promise.all([
    db.select().from(t.readerBooks).where(eq(t.readerBooks.userId, userId)),
    db.select().from(t.readerHighlights).where(eq(t.readerHighlights.userId, userId)),
    db.select({ value: t.userPrefs.reader, at: t.userPrefs.readerAt }).from(t.userPrefs).where(eq(t.userPrefs.userId, userId)),
  ]);
  const ms = (d: Date | null) => d?.getTime() ?? 0;
  const p = prefs[0];
  return {
    books: books.map((b) => ({
      thinker: b.thinker,
      book: b.book,
      place: b.position > 0 ? { position: b.position, title: b.chapterTitle, progress: b.progress, at: ms(b.placeAt) } : null,
      chapters: b.chaptersRead,
      shelf: { saved: b.saved, at: ms(b.savedAt) },
      finishedAt: ms(b.finishedAt),
    })),
    highlights: highlights.map((h) => ({
      id: h.id,
      thinker: h.thinker,
      book: h.book,
      position: h.position,
      block: h.block,
      start: h.rangeStart,
      end: h.rangeEnd,
      text: h.text,
      note: h.note,
      at: h.createdAt.getTime(),
      deleted: h.deletedAt !== null,
    })),
    prefs: p?.value && p.at ? { value: p.value, at: p.at.getTime() } : null,
  };
}
