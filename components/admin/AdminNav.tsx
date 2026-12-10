"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/thinkers", label: "Thinkers" },
  { href: "/admin/schools", label: "Schools" },
  { href: "/admin/eras", label: "Eras" },
  { href: "/admin/paths", label: "Paths" },
  { href: "/admin/users", label: "Users" },
];

// /admin/*/[id] routes have unknown params at build time, so usePathname suspends while the
// static shell is prerendered (Cache Components). The fallback shows the same links unhighlighted.
export default function AdminNav() {
  return (
    <Suspense fallback={<NavLinks pathname={null} />}>
      <ActiveNavLinks />
    </Suspense>
  );
}

function ActiveNavLinks() {
  return <NavLinks pathname={usePathname()} />;
}

function NavLinks({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Admin" className="-mb-px flex gap-1 overflow-x-auto">
      {LINKS.map((link) => {
        const active = pathname !== null && (link.href === "/admin" ? pathname === "/admin" : pathname.startsWith(link.href));
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 font-sans text-sm no-underline transition-colors ${
              active
                ? "border-zinc-950 font-semibold text-zinc-950 dark:border-stone-100 dark:text-stone-100"
                : "border-transparent text-zinc-600 hover:text-zinc-950 dark:text-stone-400 dark:hover:text-stone-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
