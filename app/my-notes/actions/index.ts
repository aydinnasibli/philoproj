"use server";

import { and, count, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { type ActionResult, checkRateLimit, DAY, limited, readLimit, RateLimitError } from "@/lib/rateLimit";
import { isUuid, requireUser } from "@/lib/server-utils";
import { wc } from "@/lib/utils";

/* ── Serialisable types shared with client ── */
export type MarginaliaData = { id: string; text: string; createdAt: number };
export type NoteData = {
  id: string;
  title: string;
  body: string;
  tags: string[];
  links: string[];
  marginalia: MarginaliaData[];
  /** Slug of the thinker the note is filed under; null for a loose leaf. */
  thinker: string | null;
  /** Slug of the learning path it was written on, if any. */
  path: string | null;
  pinned: boolean;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
};
/* ── Validation ── */

const marginaliumSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,50}$/i, "Invalid marginalia ID"),
  text: z.string().max(2000, "Marginalia text too long (max 2000 characters)"),
  createdAt: z.number().finite(),
});

const filedUnder = z.string().regex(/^[a-z0-9-]{1,100}$/, "Invalid thinker or path").nullable();

const noteCreateSchema = z.object({
  title: z.string().max(500).default(""),
  body: z.string().max(200_000).default(""),
  thinker: filedUnder.default(null),
  path: filedUnder.default(null),
});

const noteUpdateSchema = z.object({
  title: z.string().max(500),
  body: z.string().max(200_000),
  tags: z.array(z.string().max(50)).max(20),
  links: z.array(z.string().max(500)).max(100),
  marginalia: z
    .array(marginaliumSchema)
    .max(200)
    .refine((list) => new Set(list.map((m) => m.id)).size === list.length, "Duplicate marginalia ID"),
  thinker: filedUnder.default(null),
  // A page opened before notes had paths sends none: leave the note's path as it is.
  path: filedUnder.optional(),
  pinned: z.boolean().default(false),
  wordCount: z.number().optional(),
});

function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) throw new Error(result.error.issues[0]?.message ?? "Invalid input");
  return result.data;
}

/* ── Mapping ── */

type NoteRow = typeof t.notes.$inferSelect;

function toNote(row: NoteRow): NoteData {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    tags: row.tags,
    links: row.links,
    marginalia: row.marginalia,
    thinker: row.thinker,
    path: row.path,
    pinned: row.pinned,
    wordCount: row.wordCount,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

/* ── Notes ── */

/** Upper bound on notes loaded at once: the page files every note under its thinker, so it needs them all. */
const MAX_NOTES = 1000;

export async function listNotes(): Promise<NoteData[]> {
  const userId = await requireUser();
  await readLimit(userId, "notes");
  const rows = await db
    .select()
    .from(t.notes)
    .where(eq(t.notes.userId, userId))
    .orderBy(desc(t.notes.createdAt), desc(t.notes.id))
    .limit(MAX_NOTES);
  return rows.map(toNote);
}

export async function createNote(data: {
  title: string;
  body: string;
  thinker?: string | null;
  path?: string | null;
}): Promise<ActionResult<NoteData>> {
  return limited(async () => {
    const userId = await requireUser();
    await checkRateLimit(`${userId}:createNote`, 20, 60, {
      failOpen: true,
      message: "That is a lot of new notes in a minute. Please wait a moment and try again.",
    });
    await checkRateLimit(`${userId}:createNote:day`, 200, DAY, {
      failOpen: true,
      message: "You have written 200 new notes today, the daily limit. You can write more tomorrow.",
    });
    // The list shows MAX_NOTES; past that a new note would be invisible, and storage would be unbounded.
    const [{ n }] = await db.select({ n: count() }).from(t.notes).where(eq(t.notes.userId, userId));
    if (n >= MAX_NOTES) throw new RateLimitError(`You can keep up to ${MAX_NOTES} notes. Delete some to write more.`, 0);
    const input = parse(noteCreateSchema, data);
    // Millisecond-precision timestamps keep the keyset cursors exact.
    const now = new Date();
    const [row] = await db
      .insert(t.notes)
      .values({
        userId,
        title: input.title,
        body: input.body,
        thinker: input.thinker,
        path: input.path,
        wordCount: wc(input.body),
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    return toNote(row);
  });
}

export async function updateNote(id: string, data: Omit<NoteData, "id" | "createdAt" | "updatedAt">): Promise<ActionResult> {
  if (!isUuid(id)) throw new Error("Invalid note ID");
  return limited(async () => {
    const userId = await requireUser();
    await checkRateLimit(`${userId}:updateNote`, 120, 60, {
      failOpen: true,
      message: "Not saved: too many saves in a minute. Your next change will try again.",
    });
    const input = parse(noteUpdateSchema, data);

    const updated = await db
      .update(t.notes)
      .set({
        title: input.title,
        body: input.body,
        tags: input.tags,
        links: input.links,
        marginalia: input.marginalia,
        thinker: input.thinker,
        path: input.path,
        pinned: input.pinned,
        wordCount: wc(input.body),
        updatedAt: new Date(),
      })
      .where(and(eq(t.notes.id, id), eq(t.notes.userId, userId)))
      .returning({ id: t.notes.id });
    if (updated.length === 0) throw new Error("Note not found");
  });
}

export async function deleteNote(id: string): Promise<ActionResult> {
  if (!isUuid(id)) throw new Error("Invalid note ID");
  return limited(async () => {
    const userId = await requireUser();
    await checkRateLimit(`${userId}:deleteNote`, 20, 60, {
      failOpen: true,
      message: "That is a lot of deleting in a minute. Please wait a moment and try again.",
    });
    const deleted = await db
      .delete(t.notes)
      .where(and(eq(t.notes.id, id), eq(t.notes.userId, userId)))
      .returning({ id: t.notes.id });
    if (deleted.length === 0) throw new Error("Note not found");
  });
}

/* ── User prefs ── */

/** Names of the reader's own kinds of note, kept beside the built-in ones. */
export async function getCustomTags(): Promise<string[]> {
  const userId = await requireUser();
  await readLimit(userId, "tags");
  const [row] = await db
    .select({ customTags: t.userPrefs.customTags })
    .from(t.userPrefs)
    .where(eq(t.userPrefs.userId, userId))
    .limit(1);
  return row?.customTags.map((tag) => tag.name) ?? [];
}
