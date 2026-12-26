"use server";

import { auth } from "@clerk/nextjs/server";
import { and, asc, desc, eq, gt, inArray, isNotNull, sql } from "drizzle-orm";
import { db, t } from "@/db";
import type { StartedPath } from "@/lib/paths";
import { checkRateLimit, RateLimitError, readLimit } from "@/lib/rateLimit";
import { isUuid, requireUser } from "@/lib/server-utils";

export async function trackPhilosopherView(philosopherId: string, slug: string): Promise<void> {
  // Fire-and-forget: silently no-op for anonymous visitors or bad input rather
  // than throwing (which would surface as a 500 on every anonymous pageview).
  const { userId } = await auth();
  if (!userId) return;
  if (!isUuid(philosopherId) || typeof slug !== "string" || slug.length === 0 || slug.length > 200) return;

  try {
    await checkRateLimit(`${userId}:trackView`, 120, 60, { failOpen: true });
  } catch (err) {
    if (err instanceof RateLimitError) return;
    throw err;
  }

  try {
    await db
      .insert(t.philosopherViews)
      .values({ userId, philosopherId })
      .onConflictDoUpdate({
        target: [t.philosopherViews.userId, t.philosopherViews.philosopherId],
        set: {
          viewCount: sql`${t.philosopherViews.viewCount} + 1`,
          lastViewedAt: sql`now()`,
        },
      });
  } catch {
    // The philosopher may have been deleted between render and this call (FK violation). Ignore.
  }
}

/** Ids of the thinkers whose pages the signed-in reader has opened; null for anonymous visitors. */
export async function getViewedPhilosopherIds(): Promise<string[] | null> {
  const { userId } = await auth();
  if (!userId) return null;
  await readLimit(userId, "views");
  const rows = await db
    .select({ id: t.philosopherViews.philosopherId })
    .from(t.philosopherViews)
    .where(eq(t.philosopherViews.userId, userId));
  return rows.map((r) => r.id).filter((id): id is string => id != null);
}

/** Ordered step ids of a published path, or null if the path doesn't exist. */
async function getPathStepIds(pathSlug: string): Promise<{ pathId: string; stepIds: string[] } | null> {
  const [path] = await db
    .select({ id: t.learningPaths.id })
    .from(t.learningPaths)
    .where(and(eq(t.learningPaths.slug, pathSlug), eq(t.learningPaths.status, "published")))
    .limit(1);
  if (!path) return null;

  const steps = await db
    .select({ id: t.learningPathSteps.id })
    .from(t.learningPathSteps)
    .where(eq(t.learningPathSteps.pathId, path.id))
    .orderBy(asc(t.learningPathSteps.position));

  return { pathId: path.id, stepIds: steps.map((s) => s.id) };
}

export async function markStepComplete(
  pathSlug: string,
  stepIndex: number,
  totalSteps: number,
): Promise<{ completed: boolean }> {
  if (typeof pathSlug !== "string" || pathSlug.trim().length === 0 || pathSlug.length > 200) {
    throw new Error("Invalid pathSlug");
  }
  if (!Number.isInteger(totalSteps) || totalSteps <= 0) throw new Error("Invalid totalSteps");
  if (!Number.isInteger(stepIndex) || stepIndex < 0 || stepIndex >= totalSteps) throw new Error("Invalid stepIndex");

  const userId = await requireUser();
  try {
    await checkRateLimit(`${userId}:markStep`, 60, 60, { failOpen: true });
  } catch (err) {
    // Only scripts get here; the step is simply left unmarked.
    if (err instanceof RateLimitError) return { completed: false };
    throw err;
  }

  const path = await getPathStepIds(pathSlug);
  if (!path) throw new Error("Path not found");
  const stepId = path.stepIds[stepIndex];
  if (!stepId) throw new Error("Invalid stepIndex");

  await db.insert(t.pathStepCompletions).values({ userId, stepId }).onConflictDoNothing();

  const done = await db
    .select({ stepId: t.pathStepCompletions.stepId })
    .from(t.pathStepCompletions)
    .where(and(eq(t.pathStepCompletions.userId, userId), inArray(t.pathStepCompletions.stepId, path.stepIds)));

  if (done.length === path.stepIds.length) {
    await db.insert(t.pathCompletions).values({ userId, pathId: path.pathId }).onConflictDoNothing();
  }

  return { completed: true };
}

export async function getPathProgress(pathSlug: string): Promise<{ completedSteps: number[] }> {
  const { userId } = await auth();
  if (!userId || typeof pathSlug !== "string") return { completedSteps: [] };
  await readLimit(userId, "pathProgress");

  const path = await getPathStepIds(pathSlug);
  if (!path || path.stepIds.length === 0) return { completedSteps: [] };

  const done = await db
    .select({ stepId: t.pathStepCompletions.stepId })
    .from(t.pathStepCompletions)
    .where(and(eq(t.pathStepCompletions.userId, userId), inArray(t.pathStepCompletions.stepId, path.stepIds)));

  const doneSet = new Set(done.map((d) => d.stepId));
  const completedSteps = path.stepIds.flatMap((id, i) => (doneSet.has(id) ? [i] : []));
  return { completedSteps };
}

/** The published paths the signed-in reader has started, the one read last first, with the stations marked as
 *  read (counted from 0); null for anonymous visitors. */
export async function getMyPaths(): Promise<StartedPath[] | null> {
  const { userId } = await auth();
  if (!userId) return null;
  await readLimit(userId, "myPaths");

  const started = db
    .select({ id: t.learningPathSteps.pathId })
    .from(t.pathStepCompletions)
    .innerJoin(t.learningPathSteps, eq(t.learningPathSteps.id, t.pathStepCompletions.stepId))
    .where(eq(t.pathStepCompletions.userId, userId));
  const steps = await db
    .select({ slug: t.learningPaths.slug, readAt: t.pathStepCompletions.completedAt })
    .from(t.learningPathSteps)
    .innerJoin(t.learningPaths, eq(t.learningPaths.id, t.learningPathSteps.pathId))
    .leftJoin(
      t.pathStepCompletions,
      and(eq(t.pathStepCompletions.stepId, t.learningPathSteps.id), eq(t.pathStepCompletions.userId, userId)),
    )
    .where(and(eq(t.learningPaths.status, "published"), inArray(t.learningPaths.id, started)))
    .orderBy(asc(t.learningPathSteps.position));

  const paths = new Map<string, { total: number; read: number[]; at: number }>();
  for (const { slug, readAt } of steps) {
    const p = paths.get(slug) ?? { total: 0, read: [], at: 0 };
    if (readAt) {
      p.read.push(p.total);
      p.at = Math.max(p.at, readAt.getTime());
    }
    p.total += 1;
    paths.set(slug, p);
  }
  return [...paths].sort(([, a], [, b]) => b.at - a.at).map(([slug, p]) => ({ slug, read: p.read }));
}

/** Slugs of the thinkers the signed-in reader has opened (latest first), read or written about; null for anonymous visitors. */
export async function getMyThinkers(): Promise<string[] | null> {
  const { userId } = await auth();
  if (!userId) return null;
  await readLimit(userId, "views");
  const [opened, read, written] = await Promise.all([
    db
      .select({ slug: t.philosophers.slug })
      .from(t.philosopherViews)
      .innerJoin(t.philosophers, eq(t.philosophers.id, t.philosopherViews.philosopherId))
      .where(eq(t.philosopherViews.userId, userId))
      .orderBy(desc(t.philosopherViews.lastViewedAt)),
    db
      .selectDistinct({ slug: t.readerBooks.thinker })
      .from(t.readerBooks)
      .where(and(eq(t.readerBooks.userId, userId), gt(t.readerBooks.position, 0))),
    db
      .selectDistinct({ slug: t.notes.thinker })
      .from(t.notes)
      .where(and(eq(t.notes.userId, userId), isNotNull(t.notes.thinker))),
  ]);
  return [...new Set([...opened, ...read, ...written].flatMap((r) => (r.slug ? [r.slug] : [])))];
}
