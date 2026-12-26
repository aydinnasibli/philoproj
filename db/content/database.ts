import { createHash } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { drizzle } from "drizzle-orm/neon-http";
import * as t from "../schema";
import {
  type Book,
  canonical,
  countWords,
  type Content,
  fromParagraphs,
  KINDS,
  type Kind,
  type PathFile,
  type QuestionFile,
  type SchoolFile,
  type StepFile,
  type ThinkerFile,
  toParagraphs,
} from "./format";

export function connect() {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // Rely on the shell environment.
  }
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set (.env.local).");
  return { db: drizzle({ client: neon(url), schema: t, casing: "snake_case" }), host: new URL(url).hostname };
}
export type Db = ReturnType<typeof connect>["db"];

type Ids = Record<Kind, Map<string, string>>;
export type Snapshot = { content: Content; ids: Ids; stepIds: Map<string, string[]> };

/* ── Database → files ──────────────────────────────────────────────────── */

export async function snapshot(db: Db): Promise<Snapshot> {
  const [eras, thinkers, links, schools, members, schoolLinks, paths, steps, questions] = await Promise.all([
    db.select().from(t.eras),
    db.select().from(t.philosophers),
    db.select().from(t.philosopherLinks),
    db.select().from(t.schools),
    db.select().from(t.schoolMembers).orderBy(asc(t.schoolMembers.position)),
    db.select().from(t.schoolLinks),
    db.select().from(t.learningPaths),
    db.select().from(t.learningPathSteps).orderBy(asc(t.learningPathSteps.position)),
    db.select().from(t.questions),
  ]);

  const slugOf = <R extends { id: string; slug: string }>(rows: R[]) => new Map(rows.map((r) => [r.id, r.slug]));
  const eraSlug = slugOf(eras);
  const thinkerSlug = slugOf(thinkers);
  const schoolSlug = slugOf(schools);
  const bySlug = <R extends { slug: string }>(a: R, b: R) => a.slug.localeCompare(b.slug);

  const content: Content = {
    eras: eras.sort(bySlug).map((e) => ({
      slug: e.slug,
      title: e.title,
      tradition: e.tradition,
      startYear: e.startYear,
      endYear: e.endYear,
      description: e.description,
    })),
    thinkers: thinkers.sort(bySlug).map((p) => {
      const outgoing = (type: "mentorship" | "influence") =>
        links
          .filter((l) => l.sourceId === p.id && l.type === type)
          .map((l) => ({ thinker: thinkerSlug.get(l.targetId)!, strength: l.strength, ...(l.nature && { nature: l.nature }), ...(l.note && { note: l.note }) }));
      return canonical("thinkers", {
        slug: p.slug,
        name: p.name,
        status: p.status,
        era: p.eraId ? eraSlug.get(p.eraId) ?? null : null,
        birthYear: p.birthYear,
        deathYear: p.deathYear,
        ...(p.circa && { circa: p.circa }),
        ...(p.otherNames.length > 0 && { otherNames: p.otherNames }),
        coreBranch: p.coreBranch,
        hookQuote: p.hookQuote,
        shortSummary: p.shortSummary,
        avatarUrl: p.avatarUrl,
        ...(p.portraitCredit && { portraitCredit: p.portraitCredit }),
        networkX: p.networkX,
        networkY: p.networkY,
        wikidataId: p.wikidataId,
        wikipediaUrl: p.wikipediaUrl,
        taught: outgoing("mentorship"),
        influenced: outgoing("influence"),
        keyTakeaways: p.keyTakeaways,
        biography: toParagraphs(p.fullBiography),
        importantWorks: p.importantWorks,
        ...(p.sources.length > 0 && { sources: p.sources }),
        ...(p.startHere && { startHere: p.startHere }),
      }) as ThinkerFile;
    }),
    schools: schools.sort(bySlug).map(
      (s) =>
        canonical("schools", {
          slug: s.slug,
          title: s.title,
          status: s.status,
          eraRange: s.eraRange,
          startYear: s.startYear,
          tagline: s.tagline,
          networkX: s.networkX,
          networkY: s.networkY,
          wikidataId: s.wikidataId,
          wikipediaUrl: s.wikipediaUrl,
          members: members
            .filter((m) => m.schoolId === s.id)
            .map((m) => ({ thinker: thinkerSlug.get(m.philosopherId)!, key: m.isKeyThinker })),
          ledTo: schoolLinks.filter((l) => l.sourceId === s.id).map((l) => schoolSlug.get(l.targetId)!),
          coreIdeas: s.coreIdeas,
          description: toParagraphs(s.description),
          ...(s.sources.length > 0 && { sources: s.sources }),
        }) as SchoolFile,
    ),
    paths: paths.sort(bySlug).map((p) => ({
      slug: p.slug,
      title: p.title,
      status: p.status,
      description: p.description,
      difficulty: p.difficulty,
      estimatedMinutes: p.estimatedMinutes,
      tags: p.tags,
      steps: steps
        .filter((s) => s.pathId === p.id)
        .map((s): StepFile => {
          const base = { title: s.title, description: s.description };
          if (s.type === "philosopher") return { type: "philosopher", thinker: thinkerSlug.get(s.philosopherId ?? "") ?? "", ...base };
          if (s.type === "school") return { type: "school", school: schoolSlug.get(s.schoolId ?? "") ?? "", ...base };
          return { type: "reading", ...base, content: toParagraphs(s.readingContent) };
        }),
      ...(p.sources.length > 0 && { sources: p.sources }),
    })),
    questions: questions
      .sort(bySlug)
      .map((q) => canonical("questions", { slug: q.slug, title: q.title, topic: q.topic, status: q.status, position: q.position, summary: q.summary, ...q.body }) as QuestionFile),
  };

  const idMap = <R extends { id: string; slug: string }>(rows: R[]) => new Map(rows.map((r) => [r.slug, r.id]));
  const stepIds = new Map<string, string[]>();
  for (const s of steps) stepIds.set(s.pathId, [...(stepIds.get(s.pathId) ?? []), s.id]);

  return {
    content,
    ids: { eras: idMap(eras), thinkers: idMap(thinkers), schools: idMap(schools), paths: idMap(paths), questions: idMap(questions) },
    stepIds,
  };
}

/* ── Files vs database ─────────────────────────────────────────────────── */

export type Change = { slug: string; fields: string[] };
export type Diff = Record<Kind, { added: string[]; changed: Change[]; removed: string[]; same: number }>;

export function diff(files: Content, db: Content): Diff {
  const out = {} as Diff;
  for (const kind of KINDS) {
    const current = new Map(db[kind].map((item) => [item.slug, canonical(kind, item) as Record<string, unknown>]));
    const result: Diff[Kind] = { added: [], changed: [], removed: [], same: 0 };
    for (const item of files[kind]) {
      const before = current.get(item.slug);
      if (!before) {
        result.added.push(item.slug);
        continue;
      }
      const after = canonical(kind, item) as Record<string, unknown>;
      const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
      if (fields.length) result.changed.push({ slug: item.slug, fields });
      else result.same++;
    }
    const inFiles = new Set(files[kind].map((i) => i.slug));
    result.removed = [...current.keys()].filter((slug) => !inFiles.has(slug));
    out[kind] = result;
  }
  return out;
}

/* ── Files → database ──────────────────────────────────────────────────── */

/**
 * Writes the added and changed items to the database in one transaction, matched by slug, so ids stay
 * the same and nothing that points at them (readers' progress, views, books) is lost.
 * With `prune`, items in the database that have no file are deleted.
 */
export async function apply(db: Db, files: Content, snap: Snapshot, d: Diff, { prune }: { prune: boolean }) {
  const ids: Ids = {
    eras: new Map(snap.ids.eras),
    thinkers: new Map(snap.ids.thinkers),
    schools: new Map(snap.ids.schools),
    paths: new Map(snap.ids.paths),
    questions: new Map(snap.ids.questions),
  };
  for (const kind of KINDS) for (const slug of d[kind].added) ids[kind].set(slug, crypto.randomUUID());
  const id = (kind: Kind, slug: string) => ids[kind].get(slug)!;
  const touched = (kind: Kind) => new Set([...d[kind].added, ...d[kind].changed.map((c) => c.slug)]);
  const pick = <T extends { slug: string }>(kind: Kind, items: T[]) => {
    const set = touched(kind);
    return items.filter((i) => set.has(i.slug));
  };

  const rows: BatchItem<"pg">[] = [];
  const later: BatchItem<"pg">[] = [];

  for (const e of pick("eras", files.eras)) {
    const row = { title: e.title, slug: e.slug, tradition: e.tradition, startYear: e.startYear, endYear: e.endYear, description: e.description };
    rows.push(db.insert(t.eras).values({ id: id("eras", e.slug), ...row }).onConflictDoUpdate({ target: t.eras.id, set: row }));
  }

  for (const p of pick("thinkers", files.thinkers)) {
    const c = canonical("thinkers", p) as ThinkerFile;
    const thinkerId = id("thinkers", p.slug);
    const row = {
      status: c.status,
      name: c.name,
      slug: c.slug,
      eraId: c.era ? id("eras", c.era) : null,
      birthYear: c.birthYear,
      deathYear: c.deathYear,
      circa: c.circa ?? ("" as const),
      otherNames: c.otherNames ?? [],
      hookQuote: c.hookQuote,
      coreBranch: c.coreBranch,
      networkX: c.networkX,
      networkY: c.networkY,
      shortSummary: c.shortSummary,
      fullBiography: fromParagraphs(c.biography),
      avatarUrl: c.avatarUrl,
      portraitCredit: c.portraitCredit ?? null,
      wikidataId: c.wikidataId ?? "",
      wikipediaUrl: c.wikipediaUrl ?? "",
      importantWorks: c.importantWorks,
      keyTakeaways: c.keyTakeaways,
      sources: c.sources ?? [],
      startHere: c.startHere ?? null,
    };
    rows.push(db.insert(t.philosophers).values({ id: thinkerId, ...row }).onConflictDoUpdate({ target: t.philosophers.id, set: row }));
    later.push(db.delete(t.philosopherLinks).where(eq(t.philosopherLinks.sourceId, thinkerId)));
    const links = [
      ...c.taught.map((l) => ({ ...l, type: "mentorship" as const })),
      ...c.influenced.map((l) => ({ ...l, type: "influence" as const })),
    ].map((l) => ({ sourceId: thinkerId, targetId: id("thinkers", l.thinker), type: l.type, strength: l.strength, nature: ("nature" in l && l.nature) || ("" as const), note: l.note ?? "" }));
    if (links.length) later.push(db.insert(t.philosopherLinks).values(links));
  }

  for (const s of pick("schools", files.schools) as SchoolFile[]) {
    const schoolId = id("schools", s.slug);
    const row = {
      status: s.status,
      title: s.title,
      slug: s.slug,
      eraRange: s.eraRange,
      startYear: s.startYear,
      tagline: s.tagline,
      networkX: s.networkX,
      networkY: s.networkY,
      description: fromParagraphs(s.description),
      sources: s.sources ?? [],
      coreIdeas: s.coreIdeas,
      wikidataId: s.wikidataId ?? "",
      wikipediaUrl: s.wikipediaUrl ?? "",
    };
    rows.push(db.insert(t.schools).values({ id: schoolId, ...row }).onConflictDoUpdate({ target: t.schools.id, set: row }));
    later.push(db.delete(t.schoolMembers).where(eq(t.schoolMembers.schoolId, schoolId)));
    if (s.members.length) {
      later.push(
        db.insert(t.schoolMembers).values(
          s.members.map((m, position) => ({ schoolId, philosopherId: id("thinkers", m.thinker), isKeyThinker: m.key, position })),
        ),
      );
    }
    later.push(db.delete(t.schoolLinks).where(eq(t.schoolLinks.sourceId, schoolId)));
    if (s.ledTo.length) {
      later.push(db.insert(t.schoolLinks).values(s.ledTo.map((to) => ({ sourceId: schoolId, targetId: id("schools", to) }))));
    }
  }

  for (const p of pick("paths", files.paths) as PathFile[]) {
    const pathId = id("paths", p.slug);
    const row = {
      status: p.status,
      title: p.title,
      slug: p.slug,
      description: p.description,
      difficulty: p.difficulty,
      estimatedMinutes: p.estimatedMinutes,
      tags: p.tags,
      sources: p.sources ?? [],
    };
    rows.push(db.insert(t.learningPaths).values({ id: pathId, ...row }).onConflictDoUpdate({ target: t.learningPaths.id, set: row }));
    // A step keeps its id while it stays at the same place in the path, so readers keep their progress.
    const existing = snap.stepIds.get(pathId) ?? [];
    const stepIds = p.steps.map((_, i) => existing[i] ?? crypto.randomUUID());
    later.push(
      db
        .delete(t.learningPathSteps)
        .where(and(eq(t.learningPathSteps.pathId, pathId), notInArray(t.learningPathSteps.id, stepIds.length ? stepIds : [crypto.randomUUID()]))),
    );
    p.steps.forEach((s, position) => {
      const step = {
        pathId,
        position,
        title: s.title,
        description: s.description,
        type: s.type,
        philosopherId: s.type === "philosopher" ? id("thinkers", s.thinker) : null,
        schoolId: s.type === "school" ? id("schools", s.school) : null,
        readingContent: s.type === "reading" ? fromParagraphs(s.content) : "",
      };
      later.push(
        db.insert(t.learningPathSteps).values({ id: stepIds[position], ...step }).onConflictDoUpdate({ target: t.learningPathSteps.id, set: step }),
      );
    });
  }

  for (const q of pick("questions", files.questions) as QuestionFile[]) {
    const { slug, title, topic, status, position, summary, ...body } = q;
    const row = { slug, title, topic, status, position, summary, body };
    rows.push(db.insert(t.questions).values({ id: id("questions", slug), ...row }).onConflictDoUpdate({ target: t.questions.id, set: row }));
  }

  if (prune) {
    const gone = (kind: Kind) => d[kind].removed.map((slug) => snap.ids[kind].get(slug)!);
    if (d.questions.removed.length) later.push(db.delete(t.questions).where(inArray(t.questions.id, gone("questions"))));
    if (d.paths.removed.length) later.push(db.delete(t.learningPaths).where(inArray(t.learningPaths.id, gone("paths"))));
    if (d.schools.removed.length) later.push(db.delete(t.schools).where(inArray(t.schools.id, gone("schools"))));
    if (d.thinkers.removed.length) later.push(db.delete(t.philosophers).where(inArray(t.philosophers.id, gone("thinkers"))));
    if (d.eras.removed.length) later.push(db.delete(t.eras).where(inArray(t.eras.id, gone("eras"))));
  }

  const [first, ...rest] = [...rows, ...later];
  if (first) await db.batch([first, ...rest]);
  return rows.length + later.length;
}

export function printDiff(d: Diff) {
  let total = 0;
  for (const kind of KINDS) {
    const r = d[kind];
    total += r.added.length + r.changed.length + r.removed.length;
    console.log(
      `${kind.padEnd(9)} ${r.added.length} new · ${r.changed.length} changed · ${r.removed.length} only in the database · ${r.same} unchanged`,
    );
    for (const slug of r.added) console.log(`  + ${slug}`);
    for (const c of r.changed) console.log(`  ~ ${c.slug} (${c.fields.join(", ")})`);
    for (const slug of r.removed) console.log(`  - ${slug}`);
  }
  return total;
}

/* ── Books ─────────────────────────────────────────────────────────────── */

const md5 = (s: string) => createHash("md5").update(s, "utf8").digest("hex");

/** A book as compared: its details, and each chapter with a hash of its text. */
type BookState = {
  thinker: string;
  title: string;
  author: string;
  translator: string;
  sourceName: string;
  sourceUrl: string;
  startChapter: number;
  chapters: { part: string; title: string; hash: string }[];
};
export type BookSnapshot = { books: Map<string, BookState>; ids: Map<string, string> };

const stateOf = (b: Book): BookState => ({
  thinker: b.thinker,
  title: b.title,
  author: b.author ?? "",
  translator: b.translator,
  sourceName: b.sourceName,
  sourceUrl: b.sourceUrl,
  startChapter: b.startChapter,
  chapters: b.chapters.map((c, i) => ({ part: c.part, title: c.title, hash: md5(b.bodies[i]) })),
});

/** The books in the database, without their text (only a hash of each chapter). */
export async function snapshotBooks(db: Db): Promise<BookSnapshot> {
  const [texts, chapters] = await Promise.all([
    db
      .select({
        id: t.texts.id,
        slug: t.texts.slug,
        thinker: t.philosophers.slug,
        title: t.texts.title,
        author: t.texts.author,
        translator: t.texts.translator,
        sourceName: t.texts.sourceName,
        sourceUrl: t.texts.sourceUrl,
        startPosition: t.texts.startPosition,
      })
      .from(t.texts)
      .innerJoin(t.philosophers, eq(t.philosophers.id, t.texts.philosopherId)),
    db
      .select({ textId: t.textChapters.textId, part: t.textChapters.part, title: t.textChapters.title, hash: sql<string>`md5(${t.textChapters.body})` })
      .from(t.textChapters)
      .orderBy(asc(t.textChapters.position)),
  ]);
  const books = new Map<string, BookState>();
  for (const x of texts) {
    books.set(x.slug, {
      thinker: x.thinker,
      title: x.title,
      author: x.author,
      translator: x.translator,
      sourceName: x.sourceName,
      sourceUrl: x.sourceUrl,
      startChapter: x.startPosition,
      chapters: chapters.filter((c) => c.textId === x.id).map((c) => ({ part: c.part, title: c.title, hash: c.hash })),
    });
  }
  return { books, ids: new Map(texts.map((x) => [x.slug, x.id])) };
}

export type BookDiff = { added: string[]; changed: Change[]; removed: string[]; same: number };

export function diffBooks(files: Book[], snap: BookSnapshot): BookDiff {
  const out: BookDiff = { added: [], changed: [], removed: [], same: 0 };
  for (const book of files) {
    const before = snap.books.get(book.slug);
    if (!before) {
      out.added.push(book.slug);
      continue;
    }
    const after = stateOf(book);
    const fields = (Object.keys(after) as (keyof BookState)[]).filter((k) => JSON.stringify(after[k]) !== JSON.stringify(before[k]));
    if (fields.length) out.changed.push({ slug: book.slug, fields });
    else out.same++;
  }
  const inFiles = new Set(files.map((b) => b.slug));
  out.removed = [...snap.books.keys()].filter((slug) => !inFiles.has(slug));
  return out;
}

/** Splits rows into groups of at most ~`bytes` of text, so no single statement gets too large. */
function chunks<T extends { body: string }>(rows: T[], bytes = 400_000): T[][] {
  const out: T[][] = [[]];
  let size = 0;
  for (const row of rows) {
    if (size + row.body.length > bytes && out[out.length - 1].length) {
      out.push([]);
      size = 0;
    }
    out[out.length - 1].push(row);
    size += row.body.length;
  }
  return out;
}

/**
 * Writes the added and changed books, one transaction per book (a book is up to a few MB), after the
 * rest of the content so their thinkers exist. A book keeps its id, so its reading links stay the same.
 * With `prune`, books in the database that have no folder are deleted.
 */
export async function applyBooks(db: Db, files: Book[], snap: BookSnapshot, d: BookDiff, { prune }: { prune: boolean }) {
  const touched = new Set([...d.added, ...d.changed.map((c) => c.slug)]);
  const thinkers = new Map((await db.select({ id: t.philosophers.id, slug: t.philosophers.slug }).from(t.philosophers)).map((p) => [p.slug, p.id]));
  let statements = 0;

  for (const book of files.filter((b) => touched.has(b.slug))) {
    const textId = snap.ids.get(book.slug) ?? crypto.randomUUID();
    const words = book.bodies.map(countWords);
    const row = {
      philosopherId: thinkers.get(book.thinker)!,
      slug: book.slug,
      title: book.title,
      author: book.author ?? "",
      translator: book.translator,
      sourceName: book.sourceName,
      sourceUrl: book.sourceUrl,
      // The book's length is the author's own text, without a translator's introduction.
      wordCount: words.slice(book.startChapter - 1).reduce((a, b) => a + b, 0),
      startPosition: book.startChapter,
      updatedAt: new Date(),
    };
    const rows = book.chapters.map((c, i) => ({ textId, position: i + 1, part: c.part, title: c.title, body: book.bodies[i], wordCount: words[i] }));
    const batch: BatchItem<"pg">[] = [
      db.insert(t.texts).values({ id: textId, ...row }).onConflictDoUpdate({ target: t.texts.id, set: row }),
      db.delete(t.textChapters).where(eq(t.textChapters.textId, textId)),
      ...chunks(rows).map((group) => db.insert(t.textChapters).values(group)),
    ];
    const [first, ...rest] = batch;
    await db.batch([first, ...rest]);
    statements += batch.length;
    console.log(`  ✓ ${book.slug}`);
  }

  if (prune && d.removed.length) {
    await db.delete(t.texts).where(inArray(t.texts.id, d.removed.map((slug) => snap.ids.get(slug)!)));
    statements++;
  }
  return statements;
}

export function printBookDiff(d: BookDiff) {
  console.log(`${"books".padEnd(9)} ${d.added.length} new · ${d.changed.length} changed · ${d.removed.length} only in the database · ${d.same} unchanged`);
  for (const slug of d.added) console.log(`  + ${slug}`);
  for (const c of d.changed) console.log(`  ~ ${c.slug} (${c.fields.join(", ")})`);
  for (const slug of d.removed) console.log(`  - ${slug}`);
  return d.added.length + d.changed.length + d.removed.length;
}
