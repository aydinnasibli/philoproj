import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ── Enums ─────────────────────────────────────────────────────────────── */

/** Content is only visible on the public site once published. */
export const contentStatus = pgEnum("content_status", ["draft", "published"]);
export const linkStrength = pgEnum("link_strength", ["strong", "medium", "weak"]);
/**
 * `mentorship`: source taught target (target is source's student).
 * `influence`:  source influenced target (without a direct teacher relationship).
 */
export const philosopherLinkType = pgEnum("philosopher_link_type", ["mentorship", "influence"]);
export const pathDifficulty = pgEnum("path_difficulty", ["beginner", "intermediate", "advanced"]);
export const pathStepType = pgEnum("path_step_type", ["philosopher", "school", "reading"]);
export const messageRole = pgEnum("message_role", ["user", "assistant"]);

/* ── Shared column helpers ─────────────────────────────────────────────── */

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/* ── JSON column shapes ────────────────────────────────────────────────── */

/**
 * A work on the thinker page. `text` names a book in `texts` (by its slug, under the same thinker)
 * that can be read in the app; `url` is where a free copy can be read elsewhere; `excerpt` is a short
 * passage shown with the work. All three are optional: older rows were saved before they existed.
 */
/** Who made a portrait and under what license, shown under it on the thinker page. */
export type PortraitCredit = { author: string; license: string; licenseUrl?: string; source: string };
/**
 * What a claim on the thinker page rests on. `supports` says which claim; `citation` names the source in full.
 * `text` (with `chapter`) points at one of the thinker's books in the app; `url` at a page elsewhere.
 */
export type Source = { supports: string; citation: string; url?: string; text?: string; chapter?: number };
/**
 * Which of the thinker's books to read first, in order. `text` is a book in the app (it may be kept under another
 * thinker, as Plato's Apology is under Socrates), `chapter` where to open it and `open` what that place is called.
 */
export type StartHere = {
  intro: string;
  books: { text: string; chapter: number; open: string; why: string }[];
  /** One short passage for a reader with a few minutes. */
  quick?: { text: string; chapter: number; what: string };
};
/**
 * A question's page, kept as one document (see `questions`). Thinkers and books are named by slug.
 * `quote` is copied word for word from the chapter it points at ("…" marks words left out); the push checks it.
 */
export type QuestionVoice = {
  thinker: string;
  answer: string;
  text: string;
  quote?: string;
  /** Where the quote or the argument is: a chapter to open, or a plain note when it cannot be read here. */
  source: { label: string; text?: string; chapter?: number };
};
export type QuestionBody = {
  /** The two who face each other at the top, with a one-line answer each. */
  sides: { thinker: string; answer: string }[];
  opening: string[];
  stands: { answer: string; thinkers: string[] }[];
  rounds: { question: string; voices: QuestionVoice[] }[];
  related: { question: string; why: string }[];
  sources: { citation: string; url?: string }[];
};
export type ImportantWork = { title: string; year: number; synopsis: string; excerpt?: string; url?: string; text?: string };
/** No longer read: these now live on the works (see ImportantWork). Kept until the column is dropped. */
export type PrimarySource = { title: string; url: string; description: string; excerpt: string };
/** Which of a thinker's dates are approximate. */
export type Circa = "" | "birth" | "both";
export type LinkNature = "" | "critic" | "disputed";
export type Marginalium = { id: string; text: string; createdAt: number };
export type CustomTag = { name: string; color: string };
/** How the reader likes a book set. The app checks the values when it reads them (see reading-place.ts). */
export type ReaderSettings = Record<string, string | number>;

/* ══════════════════════════════════════════════════════════════════════
   Content (managed in /admin)
   ══════════════════════════════════════════════════════════════════════ */

export const eras = pgTable("eras", {
  id: uuid().primaryKey().defaultRandom(),
  title: text().notNull(),
  slug: text().notNull().unique(),
  /** The tradition whose timeline the era belongs to ("Western", "Chinese", "Indian"…). Eras of one tradition follow each other; eras of different traditions overlap. */
  tradition: text().notNull().default("Western"),
  startYear: integer(),
  endYear: integer(),
  description: text().notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const philosophers = pgTable(
  "philosophers",
  {
    id: uuid().primaryKey().defaultRandom(),
    status: contentStatus().notNull().default("draft"),
    name: text().notNull(),
    slug: text().notNull().unique(),
    eraId: uuid().references(() => eras.id, { onDelete: "set null" }),
    /** Negative = BC. */
    birthYear: integer(),
    deathYear: integer(),
    /** Which life dates are approximate and shown with "c.". */
    circa: text().$type<Circa>().notNull().default(""),
    /** Other spellings and names people search by ("Ibn Rushd" for Averroes). */
    otherNames: jsonb().$type<string[]>().notNull().default([]),
    hookQuote: text().notNull().default(""),
    coreBranch: text().notNull().default(""),
    /** Position on the network canvas, 0–100 (%). */
    networkX: real().notNull().default(50),
    networkY: real().notNull().default(50),
    shortSummary: text().notNull().default(""),
    fullBiography: text().notNull().default(""),
    avatarUrl: text().notNull().default(""),
    portraitCredit: jsonb().$type<PortraitCredit>(),
    /** Identity links for search engines (schema.org sameAs): "Q9312" and the English Wikipedia article. */
    wikidataId: text().notNull().default(""),
    wikipediaUrl: text().notNull().default(""),
    importantWorks: jsonb().$type<ImportantWork[]>().notNull().default([]),
    keyTakeaways: jsonb().$type<string[]>().notNull().default([]),
    sources: jsonb().$type<Source[]>().notNull().default([]),
    startHere: jsonb().$type<StartHere>(),
    /** Deprecated: moved into `importantWorks` (excerpt + url). The site no longer reads it; drop once the new code is live. */
    primarySources: jsonb().$type<PrimarySource[]>().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status), index().on(t.eraId)],
);

/**
 * A public-domain book stored in full so it can be read in the app, written from content/books/ by
 * `npm run content:push`. A work on the thinker page points at it by `slug`; the reader lives at
 * /philosophers/<thinker>/read/<slug>.
 */
export const texts = pgTable(
  "texts",
  {
    id: uuid().primaryKey().defaultRandom(),
    philosopherId: uuid()
      .notNull()
      .references(() => philosophers.id, { onDelete: "cascade" }),
    slug: text().notNull(),
    title: text().notNull(),
    /** Who wrote it, when that is not the thinker it is kept under (Plato's Apology, under Socrates). */
    author: text().notNull().default(""),
    /** "Benjamin Jowett"; empty when the book was written in English. */
    translator: text().notNull().default(""),
    /** Where the text was taken from, for the credit line: "Project Gutenberg" and the book's page there. */
    sourceName: text().notNull().default(""),
    sourceUrl: text().notNull().default(""),
    /** Words in the author's own text (from `startPosition` on). */
    wordCount: integer().notNull().default(0),
    /** The chapter the author's own text starts at, after a translator's introduction ("Start reading" goes here). */
    startPosition: integer().notNull().default(1),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex().on(t.philosopherId, t.slug)],
);

/**
 * One chapter of a text, read one at a time. `body` is plain text in blocks split by a blank line:
 * a block starting "## " is a heading inside the chapter, "> " lines are verse or a quotation
 * (line breaks kept), "| " lines are a table kept in its columns, "^ " is a translator's note;
 * anything else is a paragraph, with _italics_.
 */
export const textChapters = pgTable(
  "text_chapters",
  {
    textId: uuid()
      .notNull()
      .references(() => texts.id, { onDelete: "cascade" }),
    /** 1-based reading order; also the chapter's number in its URL. */
    position: integer().notNull(),
    /** The larger division the chapter sits in ("First Part"), shown as a group in the contents; empty if none. */
    part: text().notNull().default(""),
    title: text().notNull(),
    body: text().notNull(),
    wordCount: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.textId, t.position] })],
);

export const philosopherLinks = pgTable(
  "philosopher_links",
  {
    sourceId: uuid()
      .notNull()
      .references(() => philosophers.id, { onDelete: "cascade" }),
    targetId: uuid()
      .notNull()
      .references(() => philosophers.id, { onDelete: "cascade" }),
    type: philosopherLinkType().notNull(),
    strength: linkStrength().notNull().default("strong"),
    /** "critic": the later thinker argued against the earlier one; "disputed": scholars doubt the link. */
    nature: text().$type<LinkNature>().notNull().default(""),
    /** What passed from one to the other, in a sentence; empty until written. */
    note: text().notNull().default(""),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.targetId, t.type] }),
    index().on(t.targetId),
    check("philosopher_links_no_self", sql`${t.sourceId} <> ${t.targetId}`),
  ],
);

export const schools = pgTable(
  "schools",
  {
    id: uuid().primaryKey().defaultRandom(),
    status: contentStatus().notNull().default("draft"),
    title: text().notNull(),
    slug: text().notNull().unique(),
    /** Display label, e.g. "c. 470–399 BC". */
    eraRange: text().notNull().default(""),
    /** Negative = BC. Used for ordering. */
    startYear: integer(),
    tagline: text().notNull().default(""),
    networkX: real(),
    networkY: real(),
    description: text().notNull().default(""),
    sources: jsonb().$type<Source[]>().notNull().default([]),
    coreIdeas: jsonb().$type<string[]>().notNull().default([]),
    /** Identity links for search engines (schema.org sameAs). */
    wikidataId: text().notNull().default(""),
    wikipediaUrl: text().notNull().default(""),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status)],
);

/** The big questions, each a page of thinkers who disagree. Written in content/questions/. */
export const questions = pgTable(
  "questions",
  {
    id: uuid().primaryKey().defaultRandom(),
    status: contentStatus().notNull().default("draft"),
    slug: text().notNull().unique(),
    /** Place in the list; the first is the wide one. */
    position: integer().notNull().default(0),
    /** "Could you have done otherwise?" */
    title: text().notNull(),
    /** What philosophers call it: "Free will". */
    topic: text().notNull(),
    summary: text().notNull().default(""),
    body: jsonb().$type<QuestionBody>().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status)],
);

export const schoolMembers = pgTable(
  "school_members",
  {
    schoolId: uuid()
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    philosopherId: uuid()
      .notNull()
      .references(() => philosophers.id, { onDelete: "cascade" }),
    isKeyThinker: boolean().notNull().default(false),
    position: integer().notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.schoolId, t.philosopherId] }), index().on(t.philosopherId)],
);

/** source school influenced / gave rise to target school. */
export const schoolLinks = pgTable(
  "school_links",
  {
    sourceId: uuid()
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    targetId: uuid()
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
  },
  (t) => [
    primaryKey({ columns: [t.sourceId, t.targetId] }),
    index().on(t.targetId),
    check("school_links_no_self", sql`${t.sourceId} <> ${t.targetId}`),
  ],
);

export const learningPaths = pgTable(
  "learning_paths",
  {
    id: uuid().primaryKey().defaultRandom(),
    status: contentStatus().notNull().default("draft"),
    title: text().notNull(),
    slug: text().notNull().unique(),
    description: text().notNull().default(""),
    difficulty: pathDifficulty().notNull().default("beginner"),
    estimatedMinutes: integer().notNull().default(0),
    tags: jsonb().$type<string[]>().notNull().default([]),
    sources: jsonb().$type<Source[]>().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status)],
);

export const learningPathSteps = pgTable(
  "learning_path_steps",
  {
    id: uuid().primaryKey().defaultRandom(),
    pathId: uuid()
      .notNull()
      .references(() => learningPaths.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    title: text().notNull(),
    description: text().notNull().default(""),
    type: pathStepType().notNull(),
    philosopherId: uuid().references(() => philosophers.id, { onDelete: "set null" }),
    schoolId: uuid().references(() => schools.id, { onDelete: "set null" }),
    readingContent: text().notNull().default(""),
  },
  (t) => [index().on(t.pathId, t.position)],
);

/* ══════════════════════════════════════════════════════════════════════
   User data (keyed by Clerk user id)
   ══════════════════════════════════════════════════════════════════════ */

/** Mirror of Clerk users, kept in sync by the Clerk webhook. */
export const users = pgTable("users", {
  id: text().primaryKey(), // Clerk user id
  email: text().notNull().default(""),
  username: text().notNull().default(""),
  firstName: text().notNull().default(""),
  lastName: text().notNull().default(""),
  imageUrl: text().notNull().default(""),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const notes = pgTable(
  "notes",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().notNull(),
    title: text().notNull().default(""),
    body: text().notNull().default(""),
    tags: jsonb().$type<string[]>().notNull().default([]),
    links: jsonb().$type<string[]>().notNull().default([]),
    marginalia: jsonb().$type<Marginalium[]>().notNull().default([]),
    // The thinker the note is filed under, by slug. Not a foreign key: a renamed or unpublished
    // thinker leaves the note as a loose leaf instead of blocking the content push.
    thinker: text(),
    // The learning path it was written on, by slug, for the same reason. A note can have both, either or neither.
    path: text(),
    pinned: boolean().notNull().default(false),
    wordCount: integer().notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index().on(t.userId, t.createdAt, t.id),
    index().on(t.userId, t.wordCount, t.id),
    index().on(t.userId, t.title, t.id),
  ],
);

export const userPrefs = pgTable("user_prefs", {
  userId: text().primaryKey(),
  theme: text().notNull().default("system"),
  sort: text().notNull().default("newest"),
  flatCards: boolean().notNull().default(false),
  wcGoal: integer().notNull().default(200),
  customTags: jsonb().$type<CustomTag[]>().notNull().default([]),
  reader: jsonb().$type<ReaderSettings>(),
  readerAt: timestamp({ withTimezone: true }),
});

/**
 * One reader and one book: where they stopped, the chapters read, and its place on their shelf. The book is
 * named by slugs, not a foreign key, so a content push that rewrites a book never takes the reading with it.
 * Each group of columns carries its own time, so two devices merge without undoing each other.
 */
export const readerBooks = pgTable(
  "reader_books",
  {
    userId: text().notNull(),
    thinker: text().notNull(),
    book: text().notNull(),
    /** 0 while the book is only on the shelf. */
    position: integer().notNull().default(0),
    chapterTitle: text().notNull().default(""),
    progress: real().notNull().default(0),
    placeAt: timestamp({ withTimezone: true }),
    chaptersRead: jsonb().$type<number[]>().notNull().default([]),
    /** On the "Want to read" shelf. */
    saved: boolean().notNull().default(false),
    savedAt: timestamp({ withTimezone: true }),
    finishedAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.thinker, t.book] })],
);

export const readerHighlights = pgTable(
  "reader_highlights",
  {
    userId: text().notNull(),
    /** Made in the browser from where the highlight is and when it was made. */
    id: text().notNull(),
    thinker: text().notNull(),
    book: text().notNull(),
    position: integer().notNull(),
    block: integer().notNull(),
    rangeStart: integer().notNull(),
    rangeEnd: integer().notNull(),
    /** Emptied when the highlight is removed. */
    text: text().notNull(),
    note: boolean().notNull().default(false),
    createdAt: createdAt(),
    /** Kept as a marker, so another device drops the highlight instead of sending it back. */
    deletedAt: timestamp({ withTimezone: true }),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] })],
);

export const conversations = pgTable(
  "conversations",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text().notNull(),
    philosopherSlug: text().notNull(),
    philosopherName: text().notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.userId, t.updatedAt)],
);

export const conversationMessages = pgTable(
  "conversation_messages",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    conversationId: uuid()
      .notNull()
      .references(() => conversations.id, { onDelete: "cascade" }),
    role: messageRole().notNull(),
    content: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.conversationId, t.id)],
);

export const philosopherViews = pgTable(
  "philosopher_views",
  {
    userId: text().notNull(),
    philosopherId: uuid()
      .notNull()
      .references(() => philosophers.id, { onDelete: "cascade" }),
    viewCount: integer().notNull().default(1),
    firstViewedAt: createdAt(),
    lastViewedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.philosopherId] })],
);

export const pathStepCompletions = pgTable(
  "path_step_completions",
  {
    userId: text().notNull(),
    stepId: uuid()
      .notNull()
      .references(() => learningPathSteps.id, { onDelete: "cascade" }),
    completedAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.stepId] })],
);

export const pathCompletions = pgTable(
  "path_completions",
  {
    userId: text().notNull(),
    pathId: uuid()
      .notNull()
      .references(() => learningPaths.id, { onDelete: "cascade" }),
    completedAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.pathId] })],
);
