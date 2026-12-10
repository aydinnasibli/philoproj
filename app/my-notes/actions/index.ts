"use server";

import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { z } from "zod";
import { db, t } from "@/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { decodeCursor, encodeCursor, isUuid, likeContains, requireUser } from "@/lib/server-utils";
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
  pinned: boolean;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
};
export type TagData = { name: string; color: string };
export type PrefsData = {
  theme: string;
  sort: string;
  flatCards: boolean;
  wcGoal: number;
  customTags: TagData[];
};

/* ── Validation ── */

const VALID_COLORS = [
  "green-700", "blue-600", "amber-600", "purple-600",
  "teal-600", "rose-600", "yellow-800", "cyan-700",
  "orange-700", "emerald-700", "indigo-600", "stone-500",
] as const;

const SORTS = ["newest", "oldest", "alpha", "wc"] as const;
type Sort = (typeof SORTS)[number];

const prefsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  sort: z.enum(SORTS),
  flatCards: z.boolean(),
  wcGoal: z.number().int().min(1).max(50_000),
  customTags: z
    .array(z.object({ name: z.string().min(1).max(50), color: z.enum(VALID_COLORS) }))
    .max(20),
});

const marginaliumSchema = z.object({
  id: z.string().regex(/^[a-z0-9_-]{1,50}$/i, "Invalid marginalia ID"),
  text: z.string().max(2000, "Marginalia text too long (max 2000 characters)"),
  createdAt: z.number().finite(),
});

const noteCreateSchema = z.object({
  title: z.string().max(500).default(""),
  body: z.string().max(200_000).default(""),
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
    pinned: row.pinned,
    wordCount: row.wordCount,
    createdAt: row.createdAt.getTime(),
    updatedAt: row.updatedAt.getTime(),
  };
}

/* ── Notes ── */

const PAGE_SIZE = 20;

export type NotesPage = { notes: NoteData[]; nextCursor: string | null };

const cursorSchema = z.object({ k: z.union([z.number(), z.string()]), id: z.string() });

export async function getNotes(cursor?: string, sortInput: string = "newest"): Promise<NotesPage> {
  const userId = await requireUser();
  const sort: Sort = (SORTS as readonly string[]).includes(sortInput) ? (sortInput as Sort) : "newest";

  let after: { k: number | string; id: string } | null = null;
  if (cursor) {
    const parsed = cursorSchema.safeParse(decodeCursor(cursor));
    if (!parsed.success || !isUuid(parsed.data.id)) throw new Error("Invalid cursor");
    after = parsed.data;
  }

  const n = t.notes;
  // Keyset pagination on (sort key, id) so pages stay stable while notes change.
  const plan = {
    newest: {
      order: [desc(n.createdAt), desc(n.id)],
      after: (k: number | string, id: string) =>
        sql`(${n.createdAt}, ${n.id}) < (${new Date(Number(k)).toISOString()}::timestamptz, ${id}::uuid)`,
      key: (r: NoteRow) => r.createdAt.getTime(),
    },
    oldest: {
      order: [asc(n.createdAt), asc(n.id)],
      after: (k: number | string, id: string) =>
        sql`(${n.createdAt}, ${n.id}) > (${new Date(Number(k)).toISOString()}::timestamptz, ${id}::uuid)`,
      key: (r: NoteRow) => r.createdAt.getTime(),
    },
    wc: {
      order: [desc(n.wordCount), desc(n.id)],
      after: (k: number | string, id: string) => sql`(${n.wordCount}, ${n.id}) < (${Number(k)}, ${id}::uuid)`,
      key: (r: NoteRow) => r.wordCount,
    },
    alpha: {
      order: [asc(n.title), asc(n.id)],
      after: (k: number | string, id: string) => sql`(${n.title}, ${n.id}) > (${String(k)}, ${id}::uuid)`,
      key: (r: NoteRow) => r.title,
    },
  }[sort];

  const rows = await db
    .select()
    .from(n)
    .where(after ? and(eq(n.userId, userId), plan.after(after.k, after.id)) : eq(n.userId, userId))
    .orderBy(...plan.order)
    .limit(PAGE_SIZE + 1);

  const page = rows.slice(0, PAGE_SIZE);
  const last = page[page.length - 1];
  const nextCursor = rows.length > PAGE_SIZE && last ? encodeCursor({ k: plan.key(last), id: last.id }) : null;

  return { notes: page.map(toNote), nextCursor };
}

export async function createNote(data: Pick<NoteData, "title" | "body">): Promise<NoteData> {
  const userId = await requireUser();
  await checkRateLimit(`${userId}:createNote`, 20, 60, { failOpen: true });
  const input = parse(noteCreateSchema, data);
  // Millisecond-precision timestamps keep the keyset cursors exact.
  const now = new Date();
  const [row] = await db
    .insert(t.notes)
    .values({
      userId,
      title: input.title,
      body: input.body,
      wordCount: wc(input.body),
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return toNote(row);
}

export async function updateNote(id: string, data: Omit<NoteData, "id" | "createdAt" | "updatedAt">): Promise<void> {
  if (!isUuid(id)) throw new Error("Invalid note ID");
  const userId = await requireUser();
  await checkRateLimit(`${userId}:updateNote`, 120, 60, { failOpen: true });
  const input = parse(noteUpdateSchema, data);

  const updated = await db
    .update(t.notes)
    .set({
      title: input.title,
      body: input.body,
      tags: input.tags,
      links: input.links,
      marginalia: input.marginalia,
      pinned: input.pinned,
      wordCount: wc(input.body),
      updatedAt: new Date(),
    })
    .where(and(eq(t.notes.id, id), eq(t.notes.userId, userId)))
    .returning({ id: t.notes.id });
  if (updated.length === 0) throw new Error("Note not found");
}

export async function deleteNote(id: string): Promise<void> {
  if (!isUuid(id)) throw new Error("Invalid note ID");
  const userId = await requireUser();
  await checkRateLimit(`${userId}:deleteNote`, 20, 60, { failOpen: true });
  const deleted = await db
    .delete(t.notes)
    .where(and(eq(t.notes.id, id), eq(t.notes.userId, userId)))
    .returning({ id: t.notes.id });
  if (deleted.length === 0) throw new Error("Note not found");
}

export async function searchNotes(query: string): Promise<NoteData[]> {
  const userId = await requireUser();
  const q = typeof query === "string" ? query.trim() : "";
  if (!q || q.length > 500) throw new Error("Invalid search query");
  await checkRateLimit(`${userId}:searchNotes`, 30, 60, { failOpen: true });
  const pattern = likeContains(q);
  const rows = await db
    .select()
    .from(t.notes)
    .where(and(eq(t.notes.userId, userId), or(ilike(t.notes.title, pattern), ilike(t.notes.body, pattern))))
    .orderBy(desc(t.notes.createdAt))
    .limit(50);
  return rows.map(toNote);
}

/* ── User prefs ── */

const DEFAULT_PREFS: PrefsData = { theme: "system", sort: "newest", flatCards: false, wcGoal: 200, customTags: [] };

export async function getPrefs(): Promise<PrefsData> {
  const userId = await requireUser();
  const [row] = await db.select().from(t.userPrefs).where(eq(t.userPrefs.userId, userId)).limit(1);
  if (!row) return DEFAULT_PREFS;
  return {
    theme: row.theme,
    sort: row.sort,
    flatCards: row.flatCards,
    wcGoal: row.wcGoal,
    customTags: row.customTags,
  };
}

export async function updatePrefs(prefs: PrefsData): Promise<void> {
  const input = parse(prefsSchema, prefs);
  const userId = await requireUser();
  await checkRateLimit(`${userId}:updatePrefs`, 10, 60, { failOpen: true });
  await db
    .insert(t.userPrefs)
    .values({ userId, ...input })
    .onConflictDoUpdate({ target: t.userPrefs.userId, set: input });
}
