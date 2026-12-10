import { clerkClient } from "@clerk/nextjs/server";
import Link from "next/link";
import UsersTable, { type AdminUserRow } from "@/components/admin/UsersTable";
import { AdminContainer, buttonClass, EmptyState, inputClass, PageHeader } from "@/components/admin/ui";
import { requireAdminPage } from "@/lib/admin/auth";

const PAGE_SIZE = 25;

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const me = await requireAdminPage();
  const { q = "", page = "1" } = await searchParams;
  const query = q.trim().slice(0, 100);
  const pageNum = Math.max(1, Math.min(1000, Number.parseInt(page, 10) || 1));

  const client = await clerkClient();
  const { data, totalCount } = await client.users.getUserList({
    limit: PAGE_SIZE,
    offset: (pageNum - 1) * PAGE_SIZE,
    orderBy: "-created_at",
    ...(query ? { query } : {}),
  });

  const users: AdminUserRow[] = data.map((u) => ({
    id: u.id,
    name: [u.firstName, u.lastName].filter(Boolean).join(" ") || u.username || "",
    email: u.primaryEmailAddress?.emailAddress ?? u.emailAddresses[0]?.emailAddress ?? "",
    imageUrl: u.imageUrl,
    createdAt: u.createdAt,
    lastSignInAt: u.lastSignInAt,
    isAdmin: (u.publicMetadata as { role?: string } | undefined)?.role === "admin",
  }));

  const pages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const href = (p: number) => `/admin/users?${new URLSearchParams({ ...(query ? { q: query } : {}), page: String(p) })}`;

  return (
    <AdminContainer>
      <PageHeader title="Users" description={`${totalCount} ${totalCount === 1 ? "user" : "users"}`} />
      <form className="mb-4 flex gap-2" action="/admin/users">
        <input
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Search by name or email"
          aria-label="Search users"
          className={`${inputClass} max-w-sm`}
        />
        <button type="submit" className={buttonClass.secondary}>
          Search
        </button>
      </form>

      {users.length === 0 ? (
        <EmptyState>{query ? "No users match that search." : "No users yet."}</EmptyState>
      ) : (
        <UsersTable users={users} currentUserId={me} />
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center gap-2 font-sans text-sm">
          {pageNum > 1 && (
            <Link href={href(pageNum - 1)} className={buttonClass.secondary}>
              ← Previous
            </Link>
          )}
          <span className="px-2 text-zinc-600 dark:text-stone-400">
            Page {pageNum} of {pages}
          </span>
          {pageNum < pages && (
            <Link href={href(pageNum + 1)} className={buttonClass.secondary}>
              Next →
            </Link>
          )}
        </nav>
      )}
    </AdminContainer>
  );
}
