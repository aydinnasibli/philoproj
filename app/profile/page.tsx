import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { count, eq } from "drizzle-orm";
import { db, t } from "@/db";
import ProfileClient, { type ProfileStats } from "@/components/account/ProfileClient";

export const metadata: Metadata = {
  title: "Your Profile",
  description: "Your Nousophia account: your details, your reading, your data.",
  robots: { index: false, follow: false },
};

async function getStats(userId: string): Promise<ProfileStats> {
  const n = (rows: { n: number }[]) => rows[0]?.n ?? 0;
  const [notes, dialogues, thinkers, paths] = await Promise.all([
    db.select({ n: count() }).from(t.notes).where(eq(t.notes.userId, userId)),
    db.select({ n: count() }).from(t.conversations).where(eq(t.conversations.userId, userId)),
    db.select({ n: count() }).from(t.philosopherViews).where(eq(t.philosopherViews.userId, userId)),
    db.select({ n: count() }).from(t.pathCompletions).where(eq(t.pathCompletions.userId, userId)),
  ]);
  return { notes: n(notes), dialogues: n(dialogues), thinkers: n(thinkers), paths: n(paths) };
}

export default async function ProfilePage() {
  const { userId } = await auth();
  return <ProfileClient stats={userId ? await getStats(userId) : null} />;
}
