import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, asc, desc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import type { ImportantWork, QuestionBody, Source, StartHere } from "@/db/schema";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";
import { db, t } from "@/db";
import { CONTENT_TAGS, PLACEHOLDER_SLUG } from "@/lib/content-tags";
import type {
  EraBand,
  FullPhilosopher,
  FullQuestion,
  FullSchool,
  QuestionListItem,
  QuestionPerson,
  InfluenceLink,
  LearningPathFull,
  LearningPathListItem,
  LearningPathStep,
  LibraryBook,
  LineageNode,
  PageSource,
  PhilosopherListItem,
  ReaderChapter,
  ReaderText,
  SchoolWithPhilosophers,
  ThinkerIndexItem,
} from "@/lib/types";
import { MAIN_TRADITION } from "@/lib/types";

/*
 * Public, read-only content queries. Everything here:
 *  - only returns PUBLISHED rows (drafts live in /admin only),
 *  - is cached with `use cache` and tagged, so /admin edits invalidate it,
 *  - returns the shapes the UI expects (see lib/types.ts).
 */

const published = (status: AnyPgColumn) => eq(status, "published");

function pushTo<V>(map: Map<string, V[]>, key: string, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

const toPageSources = (sources: Source[]): PageSource[] =>
  sources.map((s) => ({ supports: s.supports, citation: s.citation, url: s.url ?? "" }));

const birthOrder = sql`${t.philosophers.birthYear} asc nulls last`;
const schoolOrder = sql`${t.schools.startYear} asc nulls last`;

/** Ensures generateStaticParams never returns an empty list (Cache Components rule). */
function withPlaceholder(rows: { slug: string }[]): { slug: string }[] {
  return rows.length > 0 ? rows : [{ slug: PLACEHOLDER_SLUG }];
}

/* ── Static params ─────────────────────────────────────────────────────── */

export async function getPhilosopherSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  const rows = await db
    .select({ slug: t.philosophers.slug })
    .from(t.philosophers)
    .where(published(t.philosophers.status));
  return withPlaceholder(rows);
}

export async function getSchoolSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.schools);
  const rows = await db.select({ slug: t.schools.slug }).from(t.schools).where(published(t.schools.status));
  return withPlaceholder(rows);
}

export async function getLearningPathSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.paths);
  const rows = await db
    .select({ slug: t.learningPaths.slug })
    .from(t.learningPaths)
    .where(published(t.learningPaths.status));
  return withPlaceholder(rows);
}

/* ── Philosopher links (both ends must be published) ───────────────────── */

const linkSource = alias(t.philosophers, "link_source");
const linkTarget = alias(t.philosophers, "link_target");

async function getPublishedLinks(where?: SQL) {
  return db
    .select({
      sourceId: t.philosopherLinks.sourceId,
      targetId: t.philosopherLinks.targetId,
      type: t.philosopherLinks.type,
      strength: t.philosopherLinks.strength,
      nature: t.philosopherLinks.nature,
    })
    .from(t.philosopherLinks)
    .innerJoin(linkSource, and(eq(linkSource.id, t.philosopherLinks.sourceId), eq(linkSource.status, "published")))
    .innerJoin(linkTarget, and(eq(linkTarget.id, t.philosopherLinks.targetId), eq(linkTarget.status, "published")))
    .where(where);
}

/* ── Network / Home ────────────────────────────────────────────────────── */

export async function getLineageNodes(): Promise<LineageNode[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.eras);

  const [rows, links] = await Promise.all([
    db
      .select({
        id: t.philosophers.id,
        name: t.philosophers.name,
        slug: t.philosophers.slug,
        coreBranch: t.philosophers.coreBranch,
        hookQuote: t.philosophers.hookQuote,
        shortSummary: t.philosophers.shortSummary,
        otherNames: t.philosophers.otherNames,
        avatarUrl: t.philosophers.avatarUrl,
        portraitCredit: t.philosophers.portraitCredit,
        networkX: t.philosophers.networkX,
        networkY: t.philosophers.networkY,
        birthYear: t.philosophers.birthYear,
        deathYear: t.philosophers.deathYear,
        circa: t.philosophers.circa,
        eraId: t.eras.id,
        eraTitle: t.eras.title,
        eraSlug: t.eras.slug,
        eraDescription: t.eras.description,
      })
      .from(t.philosophers)
      .leftJoin(t.eras, eq(t.philosophers.eraId, t.eras.id))
      .where(published(t.philosophers.status))
      .orderBy(birthOrder, asc(t.philosophers.name)),
    getPublishedLinks(),
  ]);

  const mentors = new Map<string, InfluenceLink[]>();
  const students = new Map<string, InfluenceLink[]>();
  const influences = new Map<string, InfluenceLink[]>();
  for (const l of links) {
    if (l.type === "mentorship") {
      pushTo(mentors, l.targetId, { id: l.sourceId, strength: l.strength });
      pushTo(students, l.sourceId, { id: l.targetId, strength: l.strength });
    } else {
      pushTo(influences, l.targetId, { id: l.sourceId, strength: l.strength, ...(l.nature && { nature: l.nature }) });
    }
  }

  return rows.map((p) => ({
    _id: p.id,
    name: p.name,
    slug: p.slug,
    coreBranch: p.coreBranch,
    hookQuote: p.hookQuote,
    shortSummary: p.shortSummary,
    otherNames: p.otherNames,
    avatarUrl: p.avatarUrl,
    networkX: p.networkX,
    networkY: p.networkY,
    mentors: mentors.get(p.id) ?? [],
    students: students.get(p.id) ?? [],
    influences: influences.get(p.id) ?? [],
    eraId: p.eraId ?? "",
    eraTitle: p.eraTitle ?? "",
    eraSlug: p.eraSlug ?? "",
    eraDescription: p.eraDescription ?? "",
    birthYear: p.birthYear ?? 0,
    deathYear: p.deathYear ?? 0,
    circa: p.circa,
    hasPortrait: Boolean(p.avatarUrl) && !p.portraitCredit?.shows,
  }));
}

/* ── Thinkers directory ────────────────────────────────────────────────── */

export async function getPhilosophersAlpha(): Promise<PhilosopherListItem[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.eras);

  const rows = await db
    .select({
      id: t.philosophers.id,
      name: t.philosophers.name,
      slug: t.philosophers.slug,
      coreBranch: t.philosophers.coreBranch,
      birthYear: t.philosophers.birthYear,
      deathYear: t.philosophers.deathYear,
        circa: t.philosophers.circa,
      avatarUrl: t.philosophers.avatarUrl,
      hookQuote: t.philosophers.hookQuote,
      shortSummary: t.philosophers.shortSummary,
      eraId: t.eras.id,
      eraTitle: t.eras.title,
    })
    .from(t.philosophers)
    .leftJoin(t.eras, eq(t.philosophers.eraId, t.eras.id))
    .where(published(t.philosophers.status))
    .orderBy(asc(t.philosophers.name));

  return rows.map((p) => ({
    _id: p.id,
    name: p.name,
    slug: p.slug,
    coreBranch: p.coreBranch,
    birthYear: p.birthYear ?? 0,
    deathYear: p.deathYear ?? 0,
    circa: p.circa,
    avatarUrl: p.avatarUrl,
    hookQuote: p.hookQuote,
    shortSummary: p.shortSummary,
    eraTitle: p.eraTitle ?? "",
    eraId: p.eraId ?? "",
  }));
}

/** The Thinkers index: every published thinker with their era slug and how many connections they have on the map. */
export async function getThinkerIndex(): Promise<ThinkerIndexItem[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.eras);

  const [rows, links] = await Promise.all([
    db
      .select({
        id: t.philosophers.id,
        name: t.philosophers.name,
        slug: t.philosophers.slug,
        coreBranch: t.philosophers.coreBranch,
        birthYear: t.philosophers.birthYear,
        deathYear: t.philosophers.deathYear,
        circa: t.philosophers.circa,
        avatarUrl: t.philosophers.avatarUrl,
        hookQuote: t.philosophers.hookQuote,
        shortSummary: t.philosophers.shortSummary,
        otherNames: t.philosophers.otherNames,
        eraId: t.eras.id,
        eraTitle: t.eras.title,
        eraSlug: t.eras.slug,
      })
      .from(t.philosophers)
      .leftJoin(t.eras, eq(t.philosophers.eraId, t.eras.id))
      .where(published(t.philosophers.status))
      .orderBy(birthOrder, asc(t.philosophers.name)),
    getPublishedLinks(),
  ]);

  const degree = new Map<string, number>();
  for (const l of links) {
    degree.set(l.sourceId, (degree.get(l.sourceId) ?? 0) + 1);
    degree.set(l.targetId, (degree.get(l.targetId) ?? 0) + 1);
  }

  return rows.map((p) => ({
    _id: p.id,
    name: p.name,
    slug: p.slug,
    coreBranch: p.coreBranch,
    birthYear: p.birthYear ?? 0,
    deathYear: p.deathYear ?? 0,
    circa: p.circa,
    avatarUrl: p.avatarUrl,
    hookQuote: p.hookQuote,
    shortSummary: p.shortSummary,
    otherNames: p.otherNames,
    eraTitle: p.eraTitle ?? "",
    eraId: p.eraId ?? "",
    eraSlug: p.eraSlug ?? "",
    connections: degree.get(p.id) ?? 0,
  }));
}

/* ── Philosopher profile ───────────────────────────────────────────────── */

/** Looks up the books a thinker's reading order names; null when any of them is missing, so the order never has a gap. */
async function resolveStartHere(start: StartHere | null, works: ImportantWork[]): Promise<FullPhilosopher["startHere"]> {
  if (!start) return null;
  const places = [...start.books, ...(start.quick ? [start.quick] : [])];
  const rows = await db
    .select({
      slug: t.texts.slug,
      title: t.texts.title,
      author: t.texts.author,
      words: t.texts.wordCount,
      thinker: { name: t.philosophers.name, slug: t.philosophers.slug, avatarUrl: t.philosophers.avatarUrl },
      position: t.textChapters.position,
      chapterTitle: t.textChapters.title,
      chapterWords: t.textChapters.wordCount,
    })
    .from(t.texts)
    .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)))
    .innerJoin(t.textChapters, eq(t.textChapters.textId, t.texts.id))
    .where(or(...places.map((b) => and(eq(t.texts.slug, b.text), eq(t.textChapters.position, b.chapter)))));

  const find = (b: { text: string; chapter: number }) => {
    const row = rows.find((r) => r.slug === b.text && r.position === b.chapter);
    if (!row) return null;
    return {
      ...row,
      // The title the thinker's own page uses, which can differ from the translation's ("The Joyful Wisdom").
      title: works.find((w) => w.text === b.text)?.title ?? row.title,
      href: `/philosophers/${row.thinker.slug}/read/${row.slug}/${row.position}`,
    };
  };
  const books = start.books.flatMap((b) => {
    const row = find(b);
    if (!row) return [];
    return {
      title: row.title,
      author: row.author || row.thinker.name,
      thinker: { name: row.thinker.name, avatarUrl: row.thinker.avatarUrl },
      href: row.href,
      open: b.open,
      why: b.why,
      words: row.words,
      chapterWords: /\(\d+ of \d+\)$/.test(row.chapterTitle) ? 0 : row.chapterWords,
    };
  });
  if (books.length < start.books.length) return null;
  const quick = start.quick && find(start.quick);
  return { intro: start.intro, books, quick: start.quick && quick ? { title: quick.title, href: quick.href, what: start.quick.what } : null };
}

export async function getPhilosopherBySlug(slug: string): Promise<FullPhilosopher | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.eras, CONTENT_TAGS.schools);

  if (slug === PLACEHOLDER_SLUG) return null;

  const [p] = await db
    .select({
      philosopher: t.philosophers,
      eraId: t.eras.id,
      eraTitle: t.eras.title,
      eraSlug: t.eras.slug,
    })
    .from(t.philosophers)
    .leftJoin(t.eras, eq(t.philosophers.eraId, t.eras.id))
    .where(and(eq(t.philosophers.slug, slug), published(t.philosophers.status)))
    .limit(1);

  if (!p) return null;
  const { philosopher } = p;

  const ref = {
    id: linkSource.id,
    name: linkSource.name,
    slug: linkSource.slug,
    avatarUrl: linkSource.avatarUrl,
    coreBranch: linkSource.coreBranch,
    birthYear: linkSource.birthYear,
    deathYear: linkSource.deathYear,
    circa: linkSource.circa,
    nature: t.philosopherLinks.nature,
    note: t.philosopherLinks.note,
  };
  /** Published thinkers linked to this one: `incoming` = they → this one, `outgoing` = this one → them. */
  const linked = (type: "mentorship" | "influence", direction: "incoming" | "outgoing") =>
    db
      .select(ref)
      .from(t.philosopherLinks)
      .innerJoin(
        linkSource,
        and(
          eq(linkSource.id, direction === "incoming" ? t.philosopherLinks.sourceId : t.philosopherLinks.targetId),
          eq(linkSource.status, "published"),
        ),
      )
      .where(
        and(
          eq(direction === "incoming" ? t.philosopherLinks.targetId : t.philosopherLinks.sourceId, philosopher.id),
          eq(t.philosopherLinks.type, type),
        ),
      )
      .orderBy(birthOrderOf(linkSource));

  const [mentorRows, studentRows, influencedByRows, influencedRows, schoolRows, textRows] = await Promise.all([
    linked("mentorship", "incoming"), // teachers
    linked("mentorship", "outgoing"), // students
    linked("influence", "incoming"),
    linked("influence", "outgoing"),
    db
      .select({ id: t.schools.id, title: t.schools.title, slug: t.schools.slug, eraRange: t.schools.eraRange, tagline: t.schools.tagline })
      .from(t.schoolMembers)
      .innerJoin(t.schools, and(eq(t.schools.id, t.schoolMembers.schoolId), published(t.schools.status)))
      .where(eq(t.schoolMembers.philosopherId, philosopher.id))
      .orderBy(schoolOrder),
    db
      .select({ slug: t.texts.slug, wordCount: t.texts.wordCount, translator: t.texts.translator })
      .from(t.texts)
      .where(eq(t.texts.philosopherId, philosopher.id)),
  ]);
  const textBySlug = new Map(textRows.map((r) => [r.slug, r]));
  const startHere = await resolveStartHere(philosopher.startHere, philosopher.importantWorks);

  const toRef = (r: (typeof mentorRows)[number]) => ({
    _id: r.id,
    name: r.name,
    slug: r.slug,
    avatarUrl: r.avatarUrl,
    coreBranch: r.coreBranch,
    birthYear: r.birthYear ?? undefined,
    deathYear: r.deathYear ?? undefined,
    circa: r.circa,
    nature: r.nature,
    note: r.note,
  });

  return {
    _id: philosopher.id,
    updatedAt: philosopher.updatedAt.toISOString(),
    wikidataId: philosopher.wikidataId,
    wikipediaUrl: philosopher.wikipediaUrl,
    name: philosopher.name,
    slug: philosopher.slug,
    coreBranch: philosopher.coreBranch,
    birthYear: philosopher.birthYear ?? 0,
    deathYear: philosopher.deathYear ?? 0,
    circa: philosopher.circa,
    hookQuote: philosopher.hookQuote,
    shortSummary: philosopher.shortSummary,
    fullBiography: philosopher.fullBiography,
    avatarUrl: philosopher.avatarUrl,
    portraitCredit: philosopher.portraitCredit ?? null,
    importantWorks: philosopher.importantWorks.map((w) => {
      const text = w.text ? textBySlug.get(w.text) : undefined;
      return {
        title: w.title,
        year: w.year,
        synopsis: w.synopsis,
        excerpt: w.excerpt ?? "",
        url: w.url ?? "",
        ...(text && {
          read: { href: `/philosophers/${philosopher.slug}/read/${text.slug}`, words: text.wordCount, translator: text.translator },
        }),
      };
    }),
    keyTakeaways: philosopher.keyTakeaways,
    sources: philosopher.sources.map((s) => ({
      supports: s.supports,
      citation: s.citation,
      url: s.url ?? "",
      href: s.text && textBySlug.has(s.text) ? `/philosophers/${philosopher.slug}/read/${s.text}${s.chapter ? `/${s.chapter}` : ""}` : "",
    })),
    startHere,
    eraTitle: p.eraTitle ?? "",
    eraSlug: p.eraSlug ?? "",
    eraId: p.eraId ?? "",
    mentors: mentorRows.map(toRef),
    students: studentRows.map(toRef),
    influencedBy: influencedByRows.map(toRef),
    influenced: influencedRows.map(toRef),
    schools: schoolRows.map((r) => ({ _id: r.id, title: r.title, slug: r.slug, eraRange: r.eraRange, tagline: r.tagline || undefined })),
  };
}

/* ── Reader: public-domain books stored in full ────────────────────────── */

/** Every book's thinker and slug, for the reader's static params. */
export async function getTextParams(): Promise<{ slug: string; text: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  const rows = await db
    .select({ slug: t.philosophers.slug, text: t.texts.slug })
    .from(t.texts)
    .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)));
  return rows.length > 0 ? rows : [{ slug: PLACEHOLDER_SLUG, text: PLACEHOLDER_SLUG }];
}

/**
 * The chapter each book opens at, for the chapter pages' static params. The library has thousands of
 * chapters: the rest are rendered on their first visit and kept, so a build doesn't have to make them all.
 */
export async function getChapterParams(): Promise<{ slug: string; text: string; chapter: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  const rows = await db
    .select({ slug: t.philosophers.slug, text: t.texts.slug, position: t.textChapters.position })
    .from(t.textChapters)
    .innerJoin(t.texts, and(eq(t.texts.id, t.textChapters.textId), eq(t.texts.startPosition, t.textChapters.position)))
    .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)));
  return rows.length > 0
    ? rows.map((r) => ({ slug: r.slug, text: r.text, chapter: String(r.position) }))
    : [{ slug: PLACEHOLDER_SLUG, text: PLACEHOLDER_SLUG, chapter: "1" }];
}

/** A book and its contents (no chapter text), by thinker and book slug. */
export async function getReaderText(slug: string, textSlug: string): Promise<ReaderText | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  if (slug === PLACEHOLDER_SLUG) return null;

  const [row] = await db
    .select({
      text: t.texts,
      thinkerName: t.philosophers.name,
      avatarUrl: t.philosophers.avatarUrl,
      era: t.eras.title,
      works: t.philosophers.importantWorks,
    })
    .from(t.texts)
    .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)))
    .leftJoin(t.eras, eq(t.eras.id, t.philosophers.eraId))
    .where(and(eq(t.philosophers.slug, slug), eq(t.texts.slug, textSlug)))
    .limit(1);
  if (!row) return null;

  const chapters = await db
    .select({ position: t.textChapters.position, part: t.textChapters.part, title: t.textChapters.title, wordCount: t.textChapters.wordCount })
    .from(t.textChapters)
    .where(eq(t.textChapters.textId, row.text.id))
    .orderBy(asc(t.textChapters.position));
  const work = row.works.find((w) => w.text === row.text.slug);

  return {
    slug: row.text.slug,
    title: row.text.title,
    author: row.text.author || row.thinkerName,
    translator: row.text.translator,
    sourceName: row.text.sourceName,
    sourceUrl: row.text.sourceUrl,
    wordCount: row.text.wordCount,
    startPosition: Math.min(row.text.startPosition, chapters.length || 1),
    thinker: { name: row.thinkerName, slug, avatarUrl: row.avatarUrl, era: row.era ?? "" },
    year: work?.year ?? 0,
    synopsis: work?.synopsis ?? "",
    chapters,
  };
}

/** Every book in the reader with its thinker, oldest first: the Library and the home page's shelf. */
export async function getLibrary(): Promise<LibraryBook[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  const [rows, chapterRows] = await Promise.all([
    db
      .select({
        id: t.texts.id,
        slug: t.texts.slug,
        title: t.texts.title,
        author: t.texts.author,
        translator: t.texts.translator,
        wordCount: t.texts.wordCount,
        startPosition: t.texts.startPosition,
        name: t.philosophers.name,
        thinkerSlug: t.philosophers.slug,
        avatarUrl: t.philosophers.avatarUrl,
        birthYear: t.philosophers.birthYear,
        otherNames: t.philosophers.otherNames,
        works: t.philosophers.importantWorks,
        era: t.eras.title,
      })
      .from(t.texts)
      .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)))
      .leftJoin(t.eras, eq(t.eras.id, t.philosophers.eraId)),
    db
      .select({ textId: t.textChapters.textId, wordCount: t.textChapters.wordCount })
      .from(t.textChapters)
      .orderBy(asc(t.textChapters.textId), asc(t.textChapters.position)),
  ]);
  const words = new Map<string, number[]>();
  for (const c of chapterRows) pushTo(words, c.textId, c.wordCount);
  const work = (r: (typeof rows)[number]) => r.works.find((w) => w.text === r.slug);
  // Oldest first: by the year written, or the author's birth when that is not known.
  const when = (r: (typeof rows)[number]) => work(r)?.year || (r.birthYear ?? 0);
  return rows
    .sort((a, b) => when(a) - when(b))
    .map((r) => {
      const chapterWords = words.get(r.id) ?? [];
      return {
        slug: r.slug,
        title: r.title,
        author: r.author || r.name,
        otherNames: r.otherNames,
        year: work(r)?.year ?? 0,
        wordCount: r.wordCount,
        translator: r.translator,
        synopsis: work(r)?.synopsis ?? "",
        era: r.era ?? "",
        startPosition: Math.min(r.startPosition, chapterWords.length || 1),
        chapterWords,
        thinker: { name: r.name, slug: r.thinkerSlug, avatarUrl: r.avatarUrl },
      };
    });
}

/** One chapter's text. */
export async function getReaderChapter(slug: string, textSlug: string, position: number): Promise<ReaderChapter | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.philosophers);
  if (slug === PLACEHOLDER_SLUG || !Number.isInteger(position) || position < 1) return null;

  const [row] = await db
    .select({
      position: t.textChapters.position,
      part: t.textChapters.part,
      title: t.textChapters.title,
      wordCount: t.textChapters.wordCount,
      body: t.textChapters.body,
    })
    .from(t.textChapters)
    .innerJoin(t.texts, eq(t.texts.id, t.textChapters.textId))
    .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)))
    .where(and(eq(t.philosophers.slug, slug), eq(t.texts.slug, textSlug), eq(t.textChapters.position, position)))
    .limit(1);
  return row ?? null;
}

function birthOrderOf(table: typeof linkSource) {
  return sql`${table.birthYear} asc nulls last`;
}

/* ── Schools ───────────────────────────────────────────────────────────── */

type PhilosopherRef = SchoolWithPhilosophers["philosophers"][number];
type SchoolRef = SchoolWithPhilosophers["influencedBy"][number];

/** Loads published schools matching `where`, with members and school links resolved. */
async function loadSchools(where?: SQL): Promise<SchoolWithPhilosophers[]> {
  const schoolRows = await db
    .select()
    .from(t.schools)
    .where(where ? and(published(t.schools.status), where) : published(t.schools.status))
    .orderBy(schoolOrder, asc(t.schools.title));

  if (schoolRows.length === 0) return [];
  const ids = schoolRows.map((s) => s.id);

  const linkFrom = alias(t.schools, "school_link_from");
  const linkTo = alias(t.schools, "school_link_to");

  const [memberRows, linkRows] = await Promise.all([
    db
      .select({
        schoolId: t.schoolMembers.schoolId,
        isKeyThinker: t.schoolMembers.isKeyThinker,
        id: t.philosophers.id,
        name: t.philosophers.name,
        slug: t.philosophers.slug,
        avatarUrl: t.philosophers.avatarUrl,
        coreBranch: t.philosophers.coreBranch,
        birthYear: t.philosophers.birthYear,
        deathYear: t.philosophers.deathYear,
        circa: t.philosophers.circa,
        tradition: t.eras.tradition,
      })
      .from(t.schoolMembers)
      .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.schoolMembers.philosopherId), published(t.philosophers.status)))
      .leftJoin(t.eras, eq(t.eras.id, t.philosophers.eraId))
      .where(inArray(t.schoolMembers.schoolId, ids))
      .orderBy(asc(t.schoolMembers.position)),
    db
      .select({
        fromId: linkFrom.id,
        fromTitle: linkFrom.title,
        fromSlug: linkFrom.slug,
        toId: linkTo.id,
        toTitle: linkTo.title,
        toSlug: linkTo.slug,
      })
      .from(t.schoolLinks)
      .innerJoin(linkFrom, and(eq(linkFrom.id, t.schoolLinks.sourceId), eq(linkFrom.status, "published")))
      .innerJoin(linkTo, and(eq(linkTo.id, t.schoolLinks.targetId), eq(linkTo.status, "published")))
      .where(or(inArray(t.schoolLinks.sourceId, ids), inArray(t.schoolLinks.targetId, ids))),
  ]);

  const members = new Map<string, PhilosopherRef[]>();
  const keyThinkers = new Map<string, PhilosopherRef[]>();
  const traditions = new Map<string, Map<string, number>>();
  for (const m of memberRows) {
    const counts = traditions.get(m.schoolId) ?? new Map<string, number>();
    const tradition = m.tradition ?? MAIN_TRADITION;
    counts.set(tradition, (counts.get(tradition) ?? 0) + 1);
    traditions.set(m.schoolId, counts);
    const ref = {
      _id: m.id,
      name: m.name,
      slug: m.slug,
      avatarUrl: m.avatarUrl,
      coreBranch: m.coreBranch,
      birthYear: m.birthYear ?? undefined,
      deathYear: m.deathYear ?? undefined,
      circa: m.circa,
    };
    pushTo(members, m.schoolId, ref);
    if (m.isKeyThinker) pushTo(keyThinkers, m.schoolId, ref);
  }

  const influencedBy = new Map<string, SchoolRef[]>();
  const influencedTo = new Map<string, SchoolRef[]>();
  for (const l of linkRows) {
    pushTo(influencedTo, l.fromId, { _id: l.toId, title: l.toTitle, slug: l.toSlug });
    pushTo(influencedBy, l.toId, { _id: l.fromId, title: l.fromTitle, slug: l.fromSlug });
  }

  return schoolRows.map((s) => ({
    _id: s.id,
    title: s.title,
    slug: s.slug,
    eraRange: s.eraRange,
    startYear: s.startYear ?? undefined,
    tradition: [...(traditions.get(s.id) ?? [])].sort((a, b) => b[1] - a[1])[0]?.[0] ?? MAIN_TRADITION,
    tagline: s.tagline || undefined,
    networkX: s.networkX ?? undefined,
    networkY: s.networkY ?? undefined,
    description: s.description,
    coreIdeas: s.coreIdeas,
    wikidataId: s.wikidataId,
    wikipediaUrl: s.wikipediaUrl,
    philosophers: members.get(s.id) ?? [],
    keyThinkers: keyThinkers.get(s.id) ?? [],
    influencedBy: influencedBy.get(s.id) ?? [],
    influencedTo: influencedTo.get(s.id) ?? [],
  }));
}

export async function getSchoolsWithPhilosophers(): Promise<SchoolWithPhilosophers[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.schools, CONTENT_TAGS.philosophers);
  return loadSchools();
}

/**
 * All eras, tradition by tradition: the main tradition (MAIN_TRADITION) first, then the others by
 * their earliest era, each in time order. Eras within a tradition follow each other; across traditions
 * they overlap.
 */
export async function getEras(): Promise<EraBand[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.eras);
  const rows = await db
    .select({
      id: t.eras.id,
      title: t.eras.title,
      slug: t.eras.slug,
      tradition: t.eras.tradition,
      startYear: t.eras.startYear,
      endYear: t.eras.endYear,
    })
    .from(t.eras)
    .orderBy(sql`${t.eras.startYear} asc nulls last`, asc(t.eras.title));
  const rank = new Map<string, number>([[MAIN_TRADITION, 0]]);
  for (const e of rows) if (!rank.has(e.tradition)) rank.set(e.tradition, rank.size);
  return rows
    .map((e, i) => ({ e, i }))
    .sort((a, b) => rank.get(a.e.tradition)! - rank.get(b.e.tradition)! || a.i - b.i)
    .map(({ e }) => ({
      _id: e.id,
      title: e.title,
      slug: e.slug,
      tradition: e.tradition,
      startYear: e.startYear ?? undefined,
      endYear: e.endYear ?? undefined,
    }));
}

export async function getSchoolBySlug(slug: string): Promise<FullSchool | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.schools, CONTENT_TAGS.philosophers);
  if (slug === PLACEHOLDER_SLUG) return null;
  const [[school], [row]] = await Promise.all([
    loadSchools(eq(t.schools.slug, slug)),
    db.select({ sources: t.schools.sources }).from(t.schools).where(eq(t.schools.slug, slug)).limit(1),
  ]);
  return school ? { ...school, sources: toPageSources(row?.sources ?? []) } : null;
}

/* ── Learning paths ────────────────────────────────────────────────────── */

export async function getLearningPaths(): Promise<LearningPathListItem[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.paths);

  const rows = await db
    .select({
      id: t.learningPaths.id,
      title: t.learningPaths.title,
      slug: t.learningPaths.slug,
      description: t.learningPaths.description,
      difficulty: t.learningPaths.difficulty,
      estimatedMinutes: t.learningPaths.estimatedMinutes,
      tags: t.learningPaths.tags,
      stepCount: sql<number>`(select count(*)::int from ${t.learningPathSteps} where ${t.learningPathSteps}.path_id = ${t.learningPaths}.id)`,
    })
    .from(t.learningPaths)
    .where(published(t.learningPaths.status))
    .orderBy(desc(t.learningPaths.createdAt));

  // The ones that ask for no background come first, the shortest of them at the top.
  const LEVELS = ["beginner", "intermediate", "advanced"];
  rows.sort((a, b) => LEVELS.indexOf(a.difficulty) - LEVELS.indexOf(b.difficulty) || a.estimatedMinutes - b.estimatedMinutes);
  return rows.map((p) => ({
    _id: p.id,
    title: p.title,
    slug: p.slug,
    description: p.description,
    difficulty: p.difficulty,
    estimatedMinutes: p.estimatedMinutes,
    tags: p.tags,
    stepCount: p.stepCount,
  }));
}

export async function getLearningPathBySlug(slug: string): Promise<LearningPathFull | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.paths, CONTENT_TAGS.philosophers, CONTENT_TAGS.schools);

  if (slug === PLACEHOLDER_SLUG) return null;

  const [path] = await db
    .select()
    .from(t.learningPaths)
    .where(and(eq(t.learningPaths.slug, slug), published(t.learningPaths.status)))
    .limit(1);
  if (!path) return null;

  const steps = await db
    .select({
      title: t.learningPathSteps.title,
      description: t.learningPathSteps.description,
      type: t.learningPathSteps.type,
      readingContent: t.learningPathSteps.readingContent,
      philosopherId: t.philosophers.id,
      philosopherName: t.philosophers.name,
      philosopherSlug: t.philosophers.slug,
      philosopherAvatar: t.philosophers.avatarUrl,
      philosopherQuote: t.philosophers.hookQuote,
      philosopherBorn: t.philosophers.birthYear,
      philosopherDied: t.philosophers.deathYear,
      philosopherCirca: t.philosophers.circa,
      schoolId: t.schools.id,
      schoolTitle: t.schools.title,
      schoolSlug: t.schools.slug,
    })
    .from(t.learningPathSteps)
    .leftJoin(
      t.philosophers,
      and(eq(t.philosophers.id, t.learningPathSteps.philosopherId), published(t.philosophers.status)),
    )
    .leftJoin(t.schools, and(eq(t.schools.id, t.learningPathSteps.schoolId), published(t.schools.status)))
    .where(eq(t.learningPathSteps.pathId, path.id))
    .orderBy(asc(t.learningPathSteps.position));

  return {
    _id: path.id,
    title: path.title,
    slug: path.slug,
    description: path.description,
    difficulty: path.difficulty,
    estimatedMinutes: path.estimatedMinutes,
    tags: path.tags,
    sources: toPageSources(path.sources),
    stepCount: steps.length,
    steps: steps.map(
      (s): LearningPathStep => ({
        title: s.title,
        description: s.description,
        type: s.type,
        philosopher: s.philosopherId
          ? {
              _id: s.philosopherId,
              name: s.philosopherName!,
              slug: s.philosopherSlug!,
              avatarUrl: s.philosopherAvatar ?? "",
              hookQuote: s.philosopherQuote ?? "",
              birthYear: s.philosopherBorn ?? undefined,
              deathYear: s.philosopherDied ?? undefined,
              circa: s.philosopherCirca ?? undefined,
            }
          : undefined,
        school: s.schoolId ? { _id: s.schoolId, title: s.schoolTitle!, slug: s.schoolSlug! } : undefined,
        readingContent: s.readingContent || undefined,
      }),
    ),
  };
}

/* ── Sitemap ───────────────────────────────────────────────────────────── */

export type SitemapEntry = { slug: string; updatedAt: Date; image?: string };

export async function getSitemapEntries(): Promise<{
  philosophers: SitemapEntry[];
  schools: SitemapEntry[];
  paths: SitemapEntry[];
  questions: SitemapEntry[];
  /** Books in the reader, as "<thinker>/read/<book>". */
  texts: SitemapEntry[];
}> {
  "use cache";
  cacheLife("days");
  cacheTag(CONTENT_TAGS.philosophers, CONTENT_TAGS.schools, CONTENT_TAGS.paths, CONTENT_TAGS.questions);

  const [philosophers, schools, paths, textRows, questions] = await Promise.all([
    db
      .select({ slug: t.philosophers.slug, updatedAt: t.philosophers.updatedAt, image: t.philosophers.avatarUrl })
      .from(t.philosophers)
      .where(published(t.philosophers.status)),
    db.select({ slug: t.schools.slug, updatedAt: t.schools.updatedAt }).from(t.schools).where(published(t.schools.status)),
    db
      .select({ slug: t.learningPaths.slug, updatedAt: t.learningPaths.updatedAt })
      .from(t.learningPaths)
      .where(published(t.learningPaths.status)),
    db
      .select({ thinker: t.philosophers.slug, text: t.texts.slug, updatedAt: t.texts.updatedAt })
      .from(t.texts)
      .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status))),
    db.select({ slug: t.questions.slug, updatedAt: t.questions.updatedAt }).from(t.questions).where(published(t.questions.status)),
  ]);
  const texts = textRows.map((r) => ({ slug: `${r.thinker}/read/${r.text}`, updatedAt: r.updatedAt }));
  return { philosophers, schools, paths, texts, questions };
}

/* ── Questions ─────────────────────────────────────────────────────────── */

export async function getQuestionSlugs(): Promise<{ slug: string }[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.questions);
  const rows = await db.select({ slug: t.questions.slug }).from(t.questions).where(published(t.questions.status));
  return withPlaceholder(rows);
}

/** The published thinkers behind a list of slugs. One that was unpublished or renamed is simply not there. */
async function questionPeople(slugs: string[]): Promise<Map<string, QuestionPerson>> {
  if (!slugs.length) return new Map();
  const rows = await db
    .select({
      slug: t.philosophers.slug,
      name: t.philosophers.name,
      avatarUrl: t.philosophers.avatarUrl,
      birthYear: t.philosophers.birthYear,
      deathYear: t.philosophers.deathYear,
      circa: t.philosophers.circa,
    })
    .from(t.philosophers)
    .where(and(inArray(t.philosophers.slug, [...new Set(slugs)]), published(t.philosophers.status)));
  return new Map(rows.map((r) => [r.slug, { ...r, birthYear: r.birthYear ?? 0, deathYear: r.deathYear ?? 0 }]));
}

const sidesOf = (body: QuestionBody, people: Map<string, QuestionPerson>) =>
  body.sides.flatMap((s) => {
    const person = people.get(s.thinker);
    return person ? [{ person, answer: s.answer }] : [];
  });

export async function getQuestions(): Promise<QuestionListItem[]> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.questions, CONTENT_TAGS.philosophers);
  const rows = await db.select().from(t.questions).where(published(t.questions.status)).orderBy(asc(t.questions.position), asc(t.questions.slug));
  const people = await questionPeople(rows.flatMap((q) => q.body.sides.map((s) => s.thinker)));
  return rows.map((q) => ({ slug: q.slug, title: q.title, topic: q.topic, summary: q.summary, sides: sidesOf(q.body, people) }));
}

export async function getQuestionBySlug(slug: string): Promise<FullQuestion | null> {
  "use cache";
  cacheLife("weeks");
  cacheTag(CONTENT_TAGS.questions, CONTENT_TAGS.philosophers);
  if (slug === PLACEHOLDER_SLUG) return null;

  const [q] = await db.select().from(t.questions).where(and(eq(t.questions.slug, slug), published(t.questions.status))).limit(1);
  if (!q) return null;
  const { body } = q;
  const voices = body.rounds.flatMap((r) => r.voices);
  const texts = [...new Set(voices.flatMap((v) => v.source.text ?? []))];
  const related = body.related.map((r) => r.question);

  const [people, textRows, relatedRows] = await Promise.all([
    questionPeople([...body.sides, ...voices].map((v) => v.thinker).concat(body.stands.flatMap((s) => s.thinkers))),
    texts.length
      ? db
          .select({ slug: t.texts.slug, thinker: t.philosophers.slug })
          .from(t.texts)
          .innerJoin(t.philosophers, and(eq(t.philosophers.id, t.texts.philosopherId), published(t.philosophers.status)))
          .where(inArray(t.texts.slug, texts))
      : [],
    related.length
      ? db.select({ slug: t.questions.slug, title: t.questions.title }).from(t.questions).where(and(inArray(t.questions.slug, related), published(t.questions.status)))
      : [],
  ]);
  const owner = new Map(textRows.map((r) => [r.slug, r.thinker]));
  const titles = new Map(relatedRows.map((r) => [r.slug, r.title]));

  return {
    slug: q.slug,
    title: q.title,
    topic: q.topic,
    summary: q.summary,
    updatedAt: q.updatedAt.toISOString(),
    sides: sidesOf(body, people),
    opening: body.opening,
    stands: body.stands.map((s) => ({ answer: s.answer, people: s.thinkers.flatMap((x) => people.get(x) ?? []) })),
    rounds: body.rounds.map((r) => ({
      question: r.question,
      voices: r.voices.flatMap((v) => {
        const person = people.get(v.thinker);
        const book = v.source.text;
        return person
          ? [{
              person,
              answer: v.answer,
              text: v.text,
              quote: v.quote ?? "",
              source: v.source.label,
              href: book && owner.has(book) ? `/philosophers/${owner.get(book)}/read/${book}/${v.source.chapter ?? 1}` : "",
            }]
          : [];
      }),
    })),
    related: body.related.flatMap((r) => (titles.has(r.question) ? [{ slug: r.question, title: titles.get(r.question)!, why: r.why }] : [])),
    sources: body.sources.map((s) => ({ citation: s.citation, url: s.url ?? "" })),
  };
}
