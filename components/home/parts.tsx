import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/* Small pieces the home page's sections share. */

export const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

export function lifeYears(b: number, d: number): string {
  if (!b && !d) return "";
  if (b < 0 && d < 0) return `${-b}–${-d} BC`;
  if (b < 0) return `${-b} BC – AD ${d}`;
  return `${b}–${d}`;
}

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

/** A thinker's portrait in a circle, or their initial on a sheet when there is no portrait. */
export function Face({
  name,
  avatarUrl,
  px,
  className = "",
}: {
  name: string;
  avatarUrl: string;
  /** The rendered size, for the image request. */
  px: number;
  className?: string;
}) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800 ${className}`}
      style={{ width: px, height: px }}
    >
      {avatarUrl ? (
        <Image src={avatarUrl} alt="" fill sizes={`${px}px`} className="object-cover object-[50%_20%]" />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center font-serif italic text-zinc-600 dark:text-stone-300"
          style={{ fontSize: px * 0.46 }}
        >
          {initial(name)}
        </span>
      )}
    </span>
  );
}

export const textLink =
  "font-sans text-sm text-zinc-950 dark:text-stone-100 underline decoration-zinc-950/25 dark:decoration-stone-100/30 underline-offset-[5px] transition-[text-decoration-color] duration-200 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100 rounded-[2px]";

export const solidButton =
  "inline-flex items-center justify-center min-h-[46px] px-[1.4rem] rounded-full bg-zinc-950 text-stone-50 dark:bg-stone-100 dark:text-zinc-950 font-sans text-sm no-underline transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-px hover:bg-zinc-800 dark:hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100";

export const ghostButton =
  "inline-flex items-center justify-center min-h-[46px] px-[1.4rem] rounded-full border border-zinc-950/20 dark:border-stone-100/25 text-zinc-950 dark:text-stone-100 font-sans text-sm no-underline transition-[border-color,background-color] duration-300 hover:border-zinc-950/50 dark:hover:border-stone-100/60 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100";

/** A section of the home page: a heading, a line on what it holds, and where to go for all of it. */
export function HomeSection({
  id,
  title,
  lede,
  links = [],
  children,
  tone = "paper",
}: {
  id: string;
  title: string;
  lede: ReactNode;
  links?: { href: string; label: string }[];
  children: ReactNode;
  tone?: "paper" | "sheet";
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className={`overflow-x-clip border-t border-zinc-950/8 dark:border-stone-100/10 py-[clamp(4rem,9vw,8rem)] ${
        tone === "sheet" ? "bg-stone-100 dark:bg-[#141210]" : "bg-[#fafaf9] dark:bg-[#0c0a09]"
      }`}
    >
      <div className="page-container">
        <header className="mb-[clamp(2.25rem,4.5vw,4rem)] flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-12">
          <div>
            <h2
              id={`${id}-title`}
              className="m-0 font-serif font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.1rem,4.6vw,4.4rem)] leading-[0.98] tracking-[-0.025em] max-w-[18ch]"
            >
              {title}
            </h2>
            <p className="mt-4 mb-0 max-w-[56ch] font-serif text-[clamp(1.1rem,1.4vw,1.3rem)] leading-[1.5] text-zinc-600 dark:text-stone-400">
              {lede}
            </p>
          </div>
          {links.length > 0 && (
            <nav aria-label={`More: ${title}`} className="flex flex-wrap gap-x-6 gap-y-2 md:shrink-0 md:justify-end md:pb-2">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className={textLink}>
                  {l.label}
                </Link>
              ))}
            </nav>
          )}
        </header>
        {children}
      </div>
    </section>
  );
}
