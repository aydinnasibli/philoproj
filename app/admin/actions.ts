"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { del } from "@vercel/blob";
import { and, eq, notInArray, or } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { updateTag } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { db, t } from "@/db";
import { requireAdmin } from "@/lib/admin/auth";
import {
  eraInput,
  pathInput,
  philosopherInput,
  schoolInput,
  type EraInput,
  type PathInput,
  type PhilosopherInput,
  type SchoolInput,
} from "@/lib/admin/schemas";
import { CONTENT_TAGS } from "@/lib/content-tags";
import { submitToIndexNow } from "@/lib/indexnow";
import { captureServerError } from "@/lib/posthog-server";
import { mediaPathname } from "@/lib/media";
import { isUuid } from "@/lib/server-utils";
import { deleteUserData } from "@/lib/user-data";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/* ── Helpers ── */

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error };
}

function validate<T>(schema: z.ZodType<T>, input: unknown): { ok: true; data: T } | { ok: false; error: string } {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  const issue = parsed.error.issues[0];
  const where = issue?.path.length ? ` (${issue.path.join(" → ")})` : "";
  return fail(`${issue?.message ?? "Invalid input"}${where}`);
}

/** Maps database errors to messages an admin can act on. */
async function dbError(err: unknown, context: string): Promise<{ ok: false; error: string }> {
  const code =
    (err as { cause?: { code?: string } })?.cause?.code ?? (err as { code?: string })?.code ?? undefined;
  if (code === "23505") return fail("That slug is already used by another item. Pick a different slug.");
  if (code === "23503") return fail("Something this item points to no longer exists. Reload the page and try again.");
  await captureServerError(err, { context });
  return fail("Saving failed. Please try again.");
}

async function runBatch(queries: BatchItem<"pg">[]) {
  const [first, ...rest] = queries;
  if (!first) return;
  await db.batch([first, ...rest]);
}

/** Best-effort removal of an uploaded image we no longer reference (/media/… URLs only). */
async function deleteBlob(url: string | null | undefined) {
  const pathname = url ? mediaPathname(url) : null;
  if (!pathname) return;
  try {
    await del(pathname);
  } catch (err) {
    await captureServerError(err, { context: "admin: delete old blob", url });
  }
}

function uniqueBy<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/**
 * Tells IndexNow engines which pages an edit changed, after the response is sent.
 * Production only: local dev and preview deployments write to the same database but aren't the live host.
 */
function announce(paths: string[]) {
  if (process.env.VERCEL_ENV !== "production") return;
  after(async () => {
    try {
      const statuses = await submitToIndexNow([...paths, "/llms.txt"]);
      if (statuses.some((s) => s >= 400)) await captureServerError(new Error(`IndexNow returned ${statuses.join(", ")}`), { context: "admin: indexnow", paths });
    } catch (err) {
      await captureServerError(err, { context: "admin: indexnow", paths });
    }
  });
}

/* ══ Eras ══════════════════════════════════════════════════════════════ */

export async function saveEra(input: EraInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const v = validate(eraInput, input);
  if (!v.ok) return v;
  const { id: existingId, ...values } = v.data;
  const id = existingId ?? crypto.randomUUID();

  try {
    if (existingId) await db.update(t.eras).set(values).where(eq(t.eras.id, id));
    else await db.insert(t.eras).values({ id, ...values });
  } catch (err) {
    return dbError(err, "admin: save era");
  }
  updateTag(CONTENT_TAGS.eras);
  return { ok: true, data: { id } };
}

export async function deleteEra(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid id");
  try {
    // Thinkers in this era keep existing; their era becomes empty (ON DELETE SET NULL).
    await db.delete(t.eras).where(eq(t.eras.id, id));
  } catch (err) {
    return dbError(err, "admin: delete era");
  }
  updateTag(CONTENT_TAGS.eras);
  return { ok: true, data: undefined };
}

/* ══ Thinkers ══════════════════════════════════════════════════════════ */

export async function savePhilosopher(input: PhilosopherInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const v = validate(philosopherInput, input);
  if (!v.ok) return v;
  const { id: existingId, mentors, students, influencedBy, influenced, ...values } = v.data;
  const id = existingId ?? crypto.randomUUID();

  // Every relationship is stored once, from teacher/influencer (source) to student/influenced (target).
  const links = uniqueBy(
    [
      ...mentors.map((l) => ({ sourceId: l.id, targetId: id, type: "mentorship" as const, strength: l.strength })),
      ...students.map((l) => ({ sourceId: id, targetId: l.id, type: "mentorship" as const, strength: l.strength })),
      ...influencedBy.map((l) => ({ sourceId: l.id, targetId: id, type: "influence" as const, strength: l.strength })),
      ...influenced.map((l) => ({ sourceId: id, targetId: l.id, type: "influence" as const, strength: l.strength })),
    ].filter((l) => l.sourceId !== l.targetId),
    (l) => `${l.sourceId}:${l.targetId}:${l.type}`,
  );

  let previousAvatar: string | null = null;
  let previousSlug: string | null = null;
  try {
    if (existingId) {
      const [prev] = await db
        .select({ avatarUrl: t.philosophers.avatarUrl, slug: t.philosophers.slug })
        .from(t.philosophers)
        .where(eq(t.philosophers.id, id))
        .limit(1);
      if (!prev) return fail("This thinker no longer exists. Reload the page.");
      previousAvatar = prev.avatarUrl;
      previousSlug = prev.slug;
    }

    // The form does not show what a link is like (a critic, a doubted link) or its note, so they are carried over.
    const previous = existingId
      ? await db
          .select()
          .from(t.philosopherLinks)
          .where(or(eq(t.philosopherLinks.sourceId, id), eq(t.philosopherLinks.targetId, id)))
      : [];
    const before = new Map(previous.map((l) => [`${l.sourceId}:${l.targetId}:${l.type}`, l]));
    const kept = links.map((l) => {
      const old = before.get(`${l.sourceId}:${l.targetId}:${l.type}`);
      return { ...l, nature: old?.nature ?? ("" as const), note: old?.note ?? "" };
    });

    await runBatch([
      existingId
        ? db.update(t.philosophers).set(values).where(eq(t.philosophers.id, id))
        : db.insert(t.philosophers).values({ id, ...values }),
      db.delete(t.philosopherLinks).where(or(eq(t.philosopherLinks.sourceId, id), eq(t.philosopherLinks.targetId, id))),
      ...(kept.length > 0 ? [db.insert(t.philosopherLinks).values(kept)] : []),
    ]);
  } catch (err) {
    return dbError(err, "admin: save philosopher");
  }

  if (previousAvatar && previousAvatar !== values.avatarUrl) await deleteBlob(previousAvatar);
  updateTag(CONTENT_TAGS.philosophers);
  // A renamed slug's old address now 404s; announcing it lets engines drop it.
  announce([`/philosophers/${values.slug}`, ...(previousSlug && previousSlug !== values.slug ? [`/philosophers/${previousSlug}`] : []), "/philosophers"]);
  return { ok: true, data: { id } };
}

export async function deletePhilosopher(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid id");
  let avatarUrl: string | undefined;
  try {
    // Links, school memberships and view history go with it (ON DELETE CASCADE);
    // learning-path steps that pointed here keep existing without a thinker.
    const [deleted] = await db
      .delete(t.philosophers)
      .where(eq(t.philosophers.id, id))
      .returning({ avatarUrl: t.philosophers.avatarUrl, slug: t.philosophers.slug });
    avatarUrl = deleted?.avatarUrl;
    if (deleted) announce([`/philosophers/${deleted.slug}`, "/philosophers"]);
  } catch (err) {
    return dbError(err, "admin: delete philosopher");
  }
  await deleteBlob(avatarUrl);
  updateTag(CONTENT_TAGS.philosophers);
  return { ok: true, data: undefined };
}

/* ══ Schools ═══════════════════════════════════════════════════════════ */

export async function saveSchool(input: SchoolInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const v = validate(schoolInput, input);
  if (!v.ok) return v;
  const { id: existingId, members, influencedBy, influencedTo, ...values } = v.data;
  const id = existingId ?? crypto.randomUUID();

  const memberRows = uniqueBy(members, (m) => m.philosopherId).map((m, position) => ({
    schoolId: id,
    philosopherId: m.philosopherId,
    isKeyThinker: m.isKeyThinker,
    position,
  }));
  const linkRows = uniqueBy(
    [
      ...influencedBy.map((sourceId) => ({ sourceId, targetId: id })),
      ...influencedTo.map((targetId) => ({ sourceId: id, targetId })),
    ].filter((l) => l.sourceId !== l.targetId),
    (l) => `${l.sourceId}:${l.targetId}`,
  );

  try {
    await runBatch([
      existingId
        ? db.update(t.schools).set(values).where(eq(t.schools.id, id))
        : db.insert(t.schools).values({ id, ...values }),
      db.delete(t.schoolMembers).where(eq(t.schoolMembers.schoolId, id)),
      ...(memberRows.length > 0 ? [db.insert(t.schoolMembers).values(memberRows)] : []),
      db.delete(t.schoolLinks).where(or(eq(t.schoolLinks.sourceId, id), eq(t.schoolLinks.targetId, id))),
      ...(linkRows.length > 0 ? [db.insert(t.schoolLinks).values(linkRows)] : []),
    ]);
  } catch (err) {
    return dbError(err, "admin: save school");
  }
  updateTag(CONTENT_TAGS.schools);
  announce([`/schools/${values.slug}`, "/schools"]);
  return { ok: true, data: { id } };
}

export async function deleteSchool(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid id");
  try {
    const [deleted] = await db.delete(t.schools).where(eq(t.schools.id, id)).returning({ slug: t.schools.slug });
    if (deleted) announce([`/schools/${deleted.slug}`, "/schools"]);
  } catch (err) {
    return dbError(err, "admin: delete school");
  }
  updateTag(CONTENT_TAGS.schools);
  return { ok: true, data: undefined };
}

/* ══ Learning paths ════════════════════════════════════════════════════ */

export async function savePath(input: PathInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const v = validate(pathInput, input);
  if (!v.ok) return v;
  const { id: existingId, steps, ...values } = v.data;
  const id = existingId ?? crypto.randomUUID();

  // Existing steps keep their id so readers' progress on them survives edits.
  const stepRows = steps.map((s, position) => ({
    id: s.id ?? crypto.randomUUID(),
    pathId: id,
    position,
    title: s.title,
    description: s.description,
    type: s.type,
    philosopherId: s.type === "philosopher" ? s.philosopherId : null,
    schoolId: s.type === "school" ? s.schoolId : null,
    readingContent: s.type === "reading" ? s.readingContent : "",
  }));
  const keepIds = stepRows.map((s) => s.id);

  try {
    await runBatch([
      existingId
        ? db.update(t.learningPaths).set(values).where(eq(t.learningPaths.id, id))
        : db.insert(t.learningPaths).values({ id, ...values }),
      db
        .delete(t.learningPathSteps)
        .where(
          keepIds.length > 0
            ? and(eq(t.learningPathSteps.pathId, id), notInArray(t.learningPathSteps.id, keepIds))
            : eq(t.learningPathSteps.pathId, id),
        ),
      ...stepRows.map((s) =>
        db
          .insert(t.learningPathSteps)
          .values(s)
          .onConflictDoUpdate({
            target: t.learningPathSteps.id,
            set: {
              position: s.position,
              title: s.title,
              description: s.description,
              type: s.type,
              philosopherId: s.philosopherId,
              schoolId: s.schoolId,
              readingContent: s.readingContent,
            },
            // Never let a crafted step id move a step from another path.
            setWhere: eq(t.learningPathSteps.pathId, id),
          }),
      ),
    ]);
  } catch (err) {
    return dbError(err, "admin: save path");
  }
  updateTag(CONTENT_TAGS.paths);
  announce([`/paths/${values.slug}`, "/paths"]);
  return { ok: true, data: { id } };
}

export async function deletePath(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (!isUuid(id)) return fail("Invalid id");
  try {
    const [deleted] = await db.delete(t.learningPaths).where(eq(t.learningPaths.id, id)).returning({ slug: t.learningPaths.slug });
    if (deleted) announce([`/paths/${deleted.slug}`, "/paths"]);
  } catch (err) {
    return dbError(err, "admin: delete path");
  }
  updateTag(CONTENT_TAGS.paths);
  return { ok: true, data: undefined };
}

/* ══ Users ═════════════════════════════════════════════════════════════ */

const clerkUserId = z.string().regex(/^user_[A-Za-z0-9]+$/, "Invalid user id");

export async function setUserRole(userId: string, makeAdmin: boolean): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!clerkUserId.safeParse(userId).success) return fail("Invalid user id");
  if (userId === me && !makeAdmin) return fail("You can't remove your own admin role.");
  try {
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, { publicMetadata: { role: makeAdmin ? "admin" : null } });
  } catch (err) {
    await captureServerError(err, { context: "admin: set role", userId });
    return fail("Couldn't update the role. Please try again.");
  }
  return { ok: true, data: undefined };
}

export async function deleteUser(userId: string): Promise<ActionResult> {
  const me = await requireAdmin();
  if (!clerkUserId.safeParse(userId).success) return fail("Invalid user id");
  if (userId === me) return fail("You can't delete your own account here.");
  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
    // The Clerk webhook also does this; doing it here too means it works without the webhook.
    await deleteUserData(userId);
    await db.delete(t.users).where(eq(t.users.id, userId));
  } catch (err) {
    await captureServerError(err, { context: "admin: delete user", userId });
    return fail("Couldn't delete the user. Please try again.");
  }
  return { ok: true, data: undefined };
}
