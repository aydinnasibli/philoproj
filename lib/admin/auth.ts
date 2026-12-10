import "server-only";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";

/**
 * Admin = Clerk user whose publicMetadata.role is "admin", read from the
 * session token (Clerk Dashboard → Sessions → Customize session token:
 * { "metadata": "{{user.public_metadata}}" }).
 *
 * proxy.ts already blocks non-admins from /admin, but every admin page,
 * server action and API route checks again — never rely on middleware alone.
 */
export async function getAdminUserId(): Promise<string | null> {
  const { userId, sessionClaims } = await auth();
  if (!userId || sessionClaims?.metadata?.role !== "admin") return null;
  return userId;
}

/** For server actions / route handlers. */
export async function requireAdmin(): Promise<string> {
  const userId = await getAdminUserId();
  if (!userId) throw new Error("Forbidden");
  return userId;
}

/** For admin pages: non-admins get a 404 (doesn't reveal the admin area exists). */
export async function requireAdminPage(): Promise<string> {
  const userId = await getAdminUserId();
  if (!userId) notFound();
  return userId;
}
