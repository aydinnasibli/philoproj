import Link from "next/link";
import { clerkClient } from "@clerk/nextjs/server";
import { requireAdminPage } from "@/lib/admin/auth";
import { getAdminCounts } from "@/lib/admin/queries";
import { AdminContainer, PageHeader } from "@/components/admin/ui";

export default async function AdminDashboard() {
  await requireAdminPage();
  const client = await clerkClient();
  const [counts, userCount] = await Promise.all([getAdminCounts(), client.users.getCount().catch(() => null)]);

  const cards = [
    { href: "/admin/thinkers", label: "Thinkers", main: counts.philosophers.published, sub: `${counts.philosophers.draft} drafts` },
    { href: "/admin/schools", label: "Schools", main: counts.schools.published, sub: `${counts.schools.draft} drafts` },
    { href: "/admin/eras", label: "Eras", main: counts.eras, sub: "total" },
    { href: "/admin/paths", label: "Learning paths", main: counts.paths.published, sub: `${counts.paths.draft} drafts` },
    { href: "/admin/users", label: "Users", main: userCount ?? "—", sub: "signed up" },
  ];

  return (
    <AdminContainer>
      <PageHeader title="Dashboard" description="Published items are live on the site. Drafts are only visible here." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => (
          <Link
            key={c.href}
            href={c.href}
            className="rounded-sm border border-zinc-200 bg-white p-5 no-underline transition-colors hover:border-zinc-400 dark:border-stone-800 dark:bg-stone-950 dark:hover:border-stone-600"
          >
            <div className="font-sans text-sm text-zinc-600 dark:text-stone-400">{c.label}</div>
            <div className="mt-1 font-sans text-3xl font-semibold text-zinc-950 dark:text-stone-100">{c.main}</div>
            <div className="font-sans text-xs text-zinc-500 dark:text-stone-500">
              {c.label === "Eras" || c.label === "Users" ? c.sub : `published · ${c.sub}`}
            </div>
          </Link>
        ))}
      </div>
      {counts.eras === 0 && counts.philosophers.published + counts.philosophers.draft === 0 && (
        <div className="mt-8 rounded-sm border border-zinc-200 bg-white p-5 font-sans text-sm leading-relaxed text-zinc-700 dark:border-stone-800 dark:bg-stone-950 dark:text-stone-300">
          <strong className="text-zinc-950 dark:text-stone-100">Getting started:</strong> add a few{" "}
          <Link href="/admin/eras/new">eras</Link> first, then <Link href="/admin/thinkers/new">thinkers</Link> (with their
          connections), then <Link href="/admin/schools/new">schools</Link>. Set each one to <em>Published</em> when it&apos;s
          ready to go live.
        </div>
      )}
    </AdminContainer>
  );
}
