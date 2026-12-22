import "server-only";
import { eq } from "drizzle-orm";
import { db, t } from "@/db";

/**
 * Deletes everything we store for a user, in one transaction.
 * Used by the Clerk `user.deleted` webhook and by the admin "delete user" action.
 */
export async function deleteUserData(userId: string): Promise<void> {
  await db.batch([
    db.delete(t.notes).where(eq(t.notes.userId, userId)),
    db.delete(t.userPrefs).where(eq(t.userPrefs.userId, userId)),
    // conversation_messages go with their conversation (ON DELETE CASCADE).
    db.delete(t.conversations).where(eq(t.conversations.userId, userId)),
    db.delete(t.philosopherViews).where(eq(t.philosopherViews.userId, userId)),
    db.delete(t.pathStepCompletions).where(eq(t.pathStepCompletions.userId, userId)),
    db.delete(t.readerBooks).where(eq(t.readerBooks.userId, userId)),
    db.delete(t.readerHighlights).where(eq(t.readerHighlights.userId, userId)),
    db.delete(t.pathCompletions).where(eq(t.pathCompletions.userId, userId)),
  ]);
}
