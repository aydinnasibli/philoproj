import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { db, t } from "@/db";
import { getEras, getLibrary, getLineageNodes } from "@/lib/content";
import { shortName } from "@/lib/thinker-names";

type Person = { slug: string; name: string; avatarUrl: string };
export type YearInPhilosophy = {
  year: number;
  /** Years with something to show, newest first (always including this one). */
  years: number[];
  finished: { slug: string; title: string; author: string; thinker: Person }[];
  booksOpened: number;
  thinkers: number;
  eras: { title: string; tradition: string; thinkers: number }[];
  passages: number;
  notes: number;
  paths: number;
  /** The thinker they kept coming back to, and what that rests on. */
  companion: (Person & { why: string }) | null;
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A reader's year, from what their account keeps. Years run on UTC. */
export async function getYear(userId: string, wanted?: number): Promise<YearInPhilosophy> {
  const [views, books, highlights, notes, paths, nodes, eras, library] = await Promise.all([
    db
      .select({ slug: t.philosophers.slug, count: t.philosopherViews.viewCount, first: t.philosopherViews.firstViewedAt, last: t.philosopherViews.lastViewedAt })
      .from(t.philosopherViews)
      .innerJoin(t.philosophers, eq(t.philosophers.id, t.philosopherViews.philosopherId))
      .where(eq(t.philosopherViews.userId, userId)),
    db.select().from(t.readerBooks).where(eq(t.readerBooks.userId, userId)),
    db
      .select({ thinker: t.readerHighlights.thinker, at: t.readerHighlights.createdAt })
      .from(t.readerHighlights)
      .where(and(eq(t.readerHighlights.userId, userId), isNull(t.readerHighlights.deletedAt))),
    db.select({ thinker: t.notes.thinker, at: t.notes.createdAt }).from(t.notes).where(eq(t.notes.userId, userId)),
    db.select({ at: t.pathCompletions.completedAt }).from(t.pathCompletions).where(eq(t.pathCompletions.userId, userId)),
    getLineageNodes(),
    getEras(),
    getLibrary(),
  ]);

  const now = new Date();
  const thisYear = now.getUTCFullYear();
  const dates = [
    ...views.flatMap((v) => [v.first, v.last]),
    ...books.flatMap((b) => [b.placeAt, b.finishedAt]),
    ...[...highlights, ...notes, ...paths].map((r) => r.at),
  ].flatMap((d) => (d ? [d.getUTCFullYear()] : []));
  const years = [...new Set([thisYear, ...dates])].sort((a, b) => b - a);
  // In January the year worth looking back on is the one just over.
  const latest = now.getUTCMonth() === 0 && years.includes(thisYear - 1) ? thisYear - 1 : thisYear;
  const year = wanted && years.includes(wanted) ? wanted : latest;
  const inYear = (d: Date | null) => d?.getUTCFullYear() === year;

  const bySlug = new Map(nodes.map((n) => [n.slug, n]));
  const person = (slug: string): Person | null => {
    const n = bySlug.get(slug);
    return n ? { slug, name: shortName(n), avatarUrl: n.avatarUrl } : null;
  };

  const opened = views.filter((v) => inYear(v.first) || inYear(v.last));
  const read = books.filter((b) => b.position > 0 && (inYear(b.placeAt) || inYear(b.finishedAt)));
  const passages = highlights.filter((h) => inYear(h.at));
  const written = notes.filter((n) => inYear(n.at));
  const met = new Set([...opened.map((v) => v.slug), ...read.map((b) => b.thinker)].filter((s) => bySlug.has(s)));

  const perEra = new Map<string, number>();
  for (const s of met) {
    const id = bySlug.get(s)!.eraSlug;
    if (id) perEra.set(id, (perEra.get(id) ?? 0) + 1);
  }

  let companion: YearInPhilosophy["companion"] = null;
  let best = 0;
  for (const slug of met) {
    const v = opened.find((o) => o.slug === slug);
    // Visits are only a running total, so they count for the year they all fell in.
    const visits = v && inYear(v.first) && inYear(v.last) ? v.count : 0;
    const marked = passages.filter((h) => h.thinker === slug).length;
    const noted = written.filter((n) => n.thinker === slug).length;
    const opens = read.filter((b) => b.thinker === slug).length;
    const score = visits + marked + 2 * noted + 3 * opens;
    const who = person(slug);
    // Once is not coming back.
    if (!who || score < 2 || score <= best) continue;
    best = score;
    const why = [
      visits > 1 && plural(visits, "visit"),
      opens > 0 && `${plural(opens, "book")} opened`,
      marked > 0 && `${plural(marked, "passage")} marked`,
      noted > 0 && `${plural(noted, "note")} written`,
    ].filter(Boolean);
    companion = { ...who, why: why.join(", ") };
  }

  return {
    year,
    years,
    finished: books
      .filter((b) => inYear(b.finishedAt))
      .sort((a, b) => a.finishedAt!.getTime() - b.finishedAt!.getTime())
      .flatMap((b) => {
        const known = library.find((l) => l.slug === b.book && l.thinker.slug === b.thinker);
        const thinker = person(b.thinker);
        return known && thinker ? [{ slug: b.book, title: known.title, author: known.author, thinker }] : [];
      }),
    booksOpened: read.length,
    thinkers: met.size,
    eras: [...eras].sort((a, b) => (a.startYear ?? 0) - (b.startYear ?? 0)).flatMap((e) => (perEra.has(e.slug) ? [{ title: e.title, tradition: e.tradition, thinkers: perEra.get(e.slug)! }] : [])),
    passages: passages.length,
    notes: written.length,
    paths: paths.filter((p) => inYear(p.at)).length,
    companion,
  };
}

/** The year in one line, for its picture. */
export function yearLine(y: YearInPhilosophy): string {
  return [
    y.finished.length > 0 && `${plural(y.finished.length, "book")} finished`,
    plural(y.thinkers, "thinker"),
    plural(y.eras.length, "era"),
  ]
    .flatMap((part) => (part ? [part.replaceAll(" ", "\u00a0")] : []))
    .join(", ");
}
