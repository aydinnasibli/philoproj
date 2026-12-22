"use server";

import { clerkClient } from "@clerk/nextjs/server";
import { and, asc, eq, inArray, isNull } from "drizzle-orm";
import { db, t } from "@/db";
import { checkRateLimit } from "@/lib/rateLimit";
import { requireUser } from "@/lib/server-utils";
import { deleteUserData } from "@/lib/user-data";
import { captureServerError } from "@/lib/posthog-server";

type Result = { ok: true } | { ok: false; error: string };

/** Everything we hold for the signed-in user, for the "Download your data" button (GDPR portability). */
export async function exportMyData(): Promise<{ ok: true; json: string } | { ok: false; error: string }> {
  const userId = await requireUser();
  try {
    await checkRateLimit(`${userId}:exportData`, 5, 3600);
  } catch {
    return { ok: false, error: "Too many downloads. Try again in an hour." };
  }

  const [account, notes, prefs, conversations, views, steps, paths, books, highlights] = await Promise.all([
    db.select().from(t.users).where(eq(t.users.id, userId)),
    db.select().from(t.notes).where(eq(t.notes.userId, userId)).orderBy(asc(t.notes.createdAt)),
    db.select().from(t.userPrefs).where(eq(t.userPrefs.userId, userId)),
    db.select().from(t.conversations).where(eq(t.conversations.userId, userId)).orderBy(asc(t.conversations.createdAt)),
    db
      .select({ thinker: t.philosophers.slug, viewCount: t.philosopherViews.viewCount, firstViewedAt: t.philosopherViews.firstViewedAt, lastViewedAt: t.philosopherViews.lastViewedAt })
      .from(t.philosopherViews)
      .innerJoin(t.philosophers, eq(t.philosophers.id, t.philosopherViews.philosopherId))
      .where(eq(t.philosopherViews.userId, userId)),
    db.select().from(t.pathStepCompletions).where(eq(t.pathStepCompletions.userId, userId)),
    db
      .select({ path: t.learningPaths.slug, completedAt: t.pathCompletions.completedAt })
      .from(t.pathCompletions)
      .innerJoin(t.learningPaths, eq(t.learningPaths.id, t.pathCompletions.pathId))
      .where(eq(t.pathCompletions.userId, userId)),
    db.select().from(t.readerBooks).where(eq(t.readerBooks.userId, userId)),
    db
      .select()
      .from(t.readerHighlights)
      .where(and(eq(t.readerHighlights.userId, userId), isNull(t.readerHighlights.deletedAt)))
      .orderBy(asc(t.readerHighlights.createdAt)),
  ]);

  const messages = conversations.length
    ? await db
        .select()
        .from(t.conversationMessages)
        .where(inArray(t.conversationMessages.conversationId, conversations.map((c) => c.id)))
        .orderBy(asc(t.conversationMessages.id))
    : [];

  const data = {
    exportedAt: new Date().toISOString(),
    account: account[0] ?? null,
    preferences: prefs[0] ?? null,
    notes,
    conversations: conversations.map((c) => ({
      ...c,
      messages: messages.filter((m) => m.conversationId === c.id).map(({ role, content, createdAt }) => ({ role, content, createdAt })),
    })),
    thinkersOpened: views,
    pathStepsCompleted: steps,
    pathsCompleted: paths,
    books,
    highlights,
  };
  return { ok: true, json: JSON.stringify(data, null, 2) };
}

/**
 * Deletes the signed-in user's account. Clerk goes first: if it fails, nothing is lost. If our own
 * delete then fails, the `user.deleted` webhook deletes the same rows again.
 */
export async function deleteMyAccount(confirmation: string): Promise<Result> {
  const userId = await requireUser();
  if (confirmation.trim().toLowerCase() !== "delete") return { ok: false, error: "Type delete to confirm." };
  try {
    await checkRateLimit(`${userId}:deleteAccount`, 3, 3600);
  } catch {
    return { ok: false, error: "Too many attempts. Try again later." };
  }

  try {
    const client = await clerkClient();
    await client.users.deleteUser(userId);
  } catch (err) {
    await captureServerError(err, { context: "deleteMyAccount: Clerk delete failed" });
    return { ok: false, error: "We couldn't delete your account. Please try again, or write to nousophia@proton.me." };
  }

  try {
    await deleteUserData(userId);
    await db.delete(t.users).where(eq(t.users.id, userId));
  } catch (err) {
    await captureServerError(err, { context: "deleteMyAccount: DB delete failed (webhook will retry)" });
  }
  return { ok: true };
}
