import "server-only";
import { asc, count, desc, eq, or, sql } from "drizzle-orm";
import { db, t } from "@/db";
import type { EraInput, PathInput, PhilosopherInput, SchoolInput } from "@/lib/admin/schemas";

/*
 * Admin read queries. Unlike lib/content.ts these are NOT cached and include drafts.
 * Callers must have passed requireAdminPage() / requireAdmin().
 */

/* ── Dashboard ── */

export async function getAdminCounts() {
  const byStatus = (table: typeof t.philosophers | typeof t.schools | typeof t.learningPaths) =>
    db
      .select({ status: table.status, n: count() })
      .from(table)
      .groupBy(table.status)
      .then((rows) => ({
        published: rows.find((r) => r.status === "published")?.n ?? 0,
        draft: rows.find((r) => r.status === "draft")?.n ?? 0,
      }));

  const [philosophers, schools, paths, eras] = await Promise.all([
    byStatus(t.philosophers),
    byStatus(t.schools),
    byStatus(t.learningPaths),
    db.select({ n: count() }).from(t.eras).then((r) => r[0]?.n ?? 0),
  ]);
  return { philosophers, schools, paths, eras };
}

/* ── Options for <select>s ── */

export type Option = { id: string; label: string; draft?: boolean };

export async function getPhilosopherOptions(): Promise<Option[]> {
  const rows = await db
    .select({ id: t.philosophers.id, name: t.philosophers.name, status: t.philosophers.status })
    .from(t.philosophers)
    .orderBy(asc(t.philosophers.name));
  return rows.map((r) => ({ id: r.id, label: r.name, draft: r.status === "draft" }));
}

export async function getSchoolOptions(): Promise<Option[]> {
  const rows = await db
    .select({ id: t.schools.id, title: t.schools.title, status: t.schools.status })
    .from(t.schools)
    .orderBy(asc(t.schools.title));
  return rows.map((r) => ({ id: r.id, label: r.title, draft: r.status === "draft" }));
}

export async function getEraOptions(): Promise<Option[]> {
  const rows = await db
    .select({ id: t.eras.id, title: t.eras.title })
    .from(t.eras)
    .orderBy(sql`${t.eras.startYear} asc nulls last`, asc(t.eras.title));
  return rows.map((r) => ({ id: r.id, label: r.title }));
}

/* ── Thinkers ── */

export async function listPhilosophers() {
  return db
    .select({
      id: t.philosophers.id,
      name: t.philosophers.name,
      slug: t.philosophers.slug,
      status: t.philosophers.status,
      birthYear: t.philosophers.birthYear,
      deathYear: t.philosophers.deathYear,
      eraTitle: t.eras.title,
      updatedAt: t.philosophers.updatedAt,
    })
    .from(t.philosophers)
    .leftJoin(t.eras, eq(t.philosophers.eraId, t.eras.id))
    .orderBy(asc(t.philosophers.name));
}

export async function getPhilosopherForEdit(id: string): Promise<PhilosopherInput | null> {
  const [p] = await db.select().from(t.philosophers).where(eq(t.philosophers.id, id)).limit(1);
  if (!p) return null;

  const links = await db
    .select()
    .from(t.philosopherLinks)
    .where(or(eq(t.philosopherLinks.sourceId, id), eq(t.philosopherLinks.targetId, id)));

  const pick = (type: "mentorship" | "influence", side: "incoming" | "outgoing") =>
    links
      .filter((l) => l.type === type && (side === "incoming" ? l.targetId === id : l.sourceId === id))
      .map((l) => ({ id: side === "incoming" ? l.sourceId : l.targetId, strength: l.strength }));

  return {
    id: p.id,
    status: p.status,
    name: p.name,
    slug: p.slug,
    eraId: p.eraId,
    birthYear: p.birthYear,
    deathYear: p.deathYear,
    hookQuote: p.hookQuote,
    coreBranch: p.coreBranch,
    networkX: p.networkX,
    networkY: p.networkY,
    shortSummary: p.shortSummary,
    fullBiography: p.fullBiography,
    avatarUrl: p.avatarUrl,
    wikidataId: p.wikidataId,
    wikipediaUrl: p.wikipediaUrl,
    importantWorks: p.importantWorks.map((w) => ({
      title: w.title,
      year: w.year,
      synopsis: w.synopsis,
      excerpt: w.excerpt ?? "",
      url: w.url ?? "",
      text: w.text ?? "",
    })),
    keyTakeaways: p.keyTakeaways,
    mentors: pick("mentorship", "incoming"),
    students: pick("mentorship", "outgoing"),
    influencedBy: pick("influence", "incoming"),
    influenced: pick("influence", "outgoing"),
  };
}

/** The books in a thinker's reader (added as files in content/books/), to attach to their works. */
export async function getTextOptions(philosopherId: string): Promise<{ slug: string; title: string }[]> {
  return db
    .select({ slug: t.texts.slug, title: t.texts.title })
    .from(t.texts)
    .where(eq(t.texts.philosopherId, philosopherId))
    .orderBy(asc(t.texts.title));
}

/* ── Eras ── */

export async function listEras() {
  return db
    .select({
      id: t.eras.id,
      title: t.eras.title,
      slug: t.eras.slug,
      tradition: t.eras.tradition,
      startYear: t.eras.startYear,
      endYear: t.eras.endYear,
      philosopherCount: sql<number>`(select count(*)::int from ${t.philosophers} where ${t.philosophers}.era_id = ${t.eras}.id)`,
    })
    .from(t.eras)
    .orderBy(asc(t.eras.tradition), sql`${t.eras.startYear} asc nulls last`, asc(t.eras.title));
}

export async function getEraForEdit(id: string): Promise<EraInput | null> {
  const [e] = await db.select().from(t.eras).where(eq(t.eras.id, id)).limit(1);
  if (!e) return null;
  return {
    id: e.id,
    title: e.title,
    slug: e.slug,
    tradition: e.tradition,
    startYear: e.startYear,
    endYear: e.endYear,
    description: e.description,
  };
}

/* ── Schools ── */

export async function listSchools() {
  return db
    .select({
      id: t.schools.id,
      title: t.schools.title,
      slug: t.schools.slug,
      status: t.schools.status,
      eraRange: t.schools.eraRange,
      updatedAt: t.schools.updatedAt,
      memberCount: sql<number>`(select count(*)::int from ${t.schoolMembers} where ${t.schoolMembers}.school_id = ${t.schools}.id)`,
    })
    .from(t.schools)
    .orderBy(sql`${t.schools.startYear} asc nulls last`, asc(t.schools.title));
}

export async function getSchoolForEdit(id: string): Promise<SchoolInput | null> {
  const [s] = await db.select().from(t.schools).where(eq(t.schools.id, id)).limit(1);
  if (!s) return null;

  const [members, links] = await Promise.all([
    db
      .select({ philosopherId: t.schoolMembers.philosopherId, isKeyThinker: t.schoolMembers.isKeyThinker })
      .from(t.schoolMembers)
      .where(eq(t.schoolMembers.schoolId, id))
      .orderBy(asc(t.schoolMembers.position)),
    db
      .select()
      .from(t.schoolLinks)
      .where(or(eq(t.schoolLinks.sourceId, id), eq(t.schoolLinks.targetId, id))),
  ]);

  return {
    id: s.id,
    status: s.status,
    title: s.title,
    slug: s.slug,
    eraRange: s.eraRange,
    startYear: s.startYear,
    tagline: s.tagline,
    networkX: s.networkX,
    networkY: s.networkY,
    description: s.description,
    coreIdeas: s.coreIdeas,
    wikidataId: s.wikidataId,
    wikipediaUrl: s.wikipediaUrl,
    members,
    influencedBy: links.filter((l) => l.targetId === id).map((l) => l.sourceId),
    influencedTo: links.filter((l) => l.sourceId === id).map((l) => l.targetId),
  };
}

/* ── Learning paths ── */

export async function listPaths() {
  return db
    .select({
      id: t.learningPaths.id,
      title: t.learningPaths.title,
      slug: t.learningPaths.slug,
      status: t.learningPaths.status,
      difficulty: t.learningPaths.difficulty,
      updatedAt: t.learningPaths.updatedAt,
      stepCount: sql<number>`(select count(*)::int from ${t.learningPathSteps} where ${t.learningPathSteps}.path_id = ${t.learningPaths}.id)`,
    })
    .from(t.learningPaths)
    .orderBy(desc(t.learningPaths.updatedAt));
}

export async function getPathForEdit(id: string): Promise<PathInput | null> {
  const [p] = await db.select().from(t.learningPaths).where(eq(t.learningPaths.id, id)).limit(1);
  if (!p) return null;
  const steps = await db
    .select()
    .from(t.learningPathSteps)
    .where(eq(t.learningPathSteps.pathId, id))
    .orderBy(asc(t.learningPathSteps.position));

  return {
    id: p.id,
    status: p.status,
    title: p.title,
    slug: p.slug,
    description: p.description,
    difficulty: p.difficulty,
    estimatedMinutes: p.estimatedMinutes,
    tags: p.tags,
    steps: steps.map((s) => ({
      id: s.id,
      title: s.title,
      description: s.description,
      type: s.type,
      philosopherId: s.philosopherId,
      schoolId: s.schoolId,
      readingContent: s.readingContent,
    })),
  };
}
