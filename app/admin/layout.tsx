import type { Metadata } from "next";
import Link from "next/link";
import AdminNav from "@/components/admin/AdminNav";
import { LogoTile } from "@/components/brand/Marks";

export const metadata: Metadata = {
  title: { absolute: "Admin · Nousophia" },
  robots: { index: false, follow: false },
};

// Access is enforced in proxy.ts and again in every admin page and action.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-stone-100 dark:bg-stone-900">
      <header className="border-b border-zinc-200 bg-white dark:border-stone-800 dark:bg-stone-950">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-x-4 px-4 pt-3 md:px-8">
          <Link href="/admin" className="flex items-center gap-2 font-sans text-sm font-semibold text-zinc-950 no-underline dark:text-stone-100">
            <LogoTile size={24} />
            Admin
          </Link>
          <Link href="/" className="font-sans text-sm text-zinc-600 no-underline hover:text-zinc-950 dark:text-stone-400 dark:hover:text-stone-100">
            View site ↗
          </Link>
          <div className="w-full">
            <AdminNav />
          </div>
        </div>
      </header>
      {children}
    </div>
  );
}
