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

export type ImportantWork = { title: string; year: number; synopsis: string };
export type PrimarySource = { title: string; url: string; description: string; excerpt: string };
export type Marginalium = { id: string; text: string; createdAt: number };
export type CustomTag = { name: string; color: string };

/* ══════════════════════════════════════════════════════════════════════
   Content (managed in /admin)
   ══════════════════════════════════════════════════════════════════════ */

export const eras = pgTable("eras", {
  id: uuid().primaryKey().defaultRandom(),
  title: text().notNull(),
  slug: text().notNull().unique(),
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
    hookQuote: text().notNull().default(""),
    coreBranch: text().notNull().default(""),
    /** Position on the network canvas, 0–100 (%). */
    networkX: real().notNull().default(50),
    networkY: real().notNull().default(50),
    shortSummary: text().notNull().default(""),
    fullBiography: text().notNull().default(""),
    avatarUrl: text().notNull().default(""),
    importantWorks: jsonb().$type<ImportantWork[]>().notNull().default([]),
    keyTakeaways: jsonb().$type<string[]>().notNull().default([]),
    primarySources: jsonb().$type<PrimarySource[]>().notNull().default([]),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index().on(t.status), index().on(t.eraId)],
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
    coreIdeas: jsonb().$type<string[]>().notNull().default([]),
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
});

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
