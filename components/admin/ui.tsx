import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

/* Simple, functional building blocks for /admin. */

export const inputClass =
  "w-full min-h-10 rounded-sm border border-zinc-300 bg-white px-3 py-2 font-sans text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-2 focus:outline-offset-0 focus:outline-zinc-900 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:focus:outline-stone-200";

const buttonBase =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-sm px-4 font-sans text-sm font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

export const buttonClass = {
  primary: `${buttonBase} bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-stone-100 dark:text-zinc-950 dark:hover:bg-white`,
  secondary: `${buttonBase} border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100 dark:hover:bg-stone-800`,
  danger: `${buttonBase} border border-red-300 bg-white text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-stone-900 dark:text-red-400 dark:hover:bg-red-950`,
  ghost: `${buttonBase} px-2 text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100`,
};

export function AdminContainer({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-5xl px-4 py-6 md:px-8 md:py-10">{children}</div>;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="m-0 font-sans text-2xl font-semibold text-zinc-950 dark:text-stone-100">{title}</h1>
        {description && <p className="m-0 mt-1 font-sans text-sm text-zinc-600 dark:text-stone-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-sm border border-zinc-200 bg-white p-4 md:p-6 dark:border-stone-800 dark:bg-stone-950">
      <h2 className="m-0 font-sans text-base font-semibold text-zinc-950 dark:text-stone-100">{title}</h2>
      {description && <p className="m-0 mt-1 font-sans text-sm text-zinc-600 dark:text-stone-400">{description}</p>}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="font-sans text-sm font-medium text-zinc-800 dark:text-stone-200">
        {label}
      </label>
      {children}
      {hint && <p className="m-0 font-sans text-xs text-zinc-500 dark:text-stone-400">{hint}</p>}
    </div>
  );
}

export function TextInput(props: ComponentProps<"input">) {
  return <input type="text" {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function TextArea(props: ComponentProps<"textarea">) {
  return <textarea rows={4} {...props} className={`${inputClass} leading-relaxed ${props.className ?? ""}`} />;
}

export function Select(props: ComponentProps<"select">) {
  return <select {...props} className={`${inputClass} ${props.className ?? ""}`} />;
}

export function ButtonLink({ href, variant = "primary", children }: { href: string; variant?: keyof typeof buttonClass; children: ReactNode }) {
  return (
    <Link href={href} className={`${buttonClass[variant]} no-underline`}>
      {children}
    </Link>
  );
}

export function StatusBadge({ status }: { status: "draft" | "published" }) {
  return status === "published" ? (
    <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 font-sans text-xs font-medium text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
      Published
    </span>
  ) : (
    <span className="inline-flex rounded-full bg-zinc-200 px-2 py-0.5 font-sans text-xs font-medium text-zinc-700 dark:bg-stone-800 dark:text-stone-300">
      Draft
    </span>
  );
}

/** Tables scroll inside their own box on narrow screens instead of widening the page. */
export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-sm border border-zinc-200 bg-white dark:border-stone-800 dark:bg-stone-950">
      <table className="w-full min-w-[560px] border-collapse font-sans text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-left dark:border-stone-800">
            {head.map((h) => (
              <th key={h} className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-stone-400">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export const tdClass = "border-b border-zinc-100 px-4 py-3 align-middle text-zinc-800 dark:border-stone-900 dark:text-stone-200";

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-dashed border-zinc-300 bg-white px-6 py-12 text-center font-sans text-sm text-zinc-600 dark:border-stone-700 dark:bg-stone-950 dark:text-stone-400">
      {children}
    </div>
  );
}

export function formatYear(y: number | null | undefined): string {
  if (y === null || y === undefined) return "—";
  return y < 0 ? `${Math.abs(y)} BC` : `AD ${y}`;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
