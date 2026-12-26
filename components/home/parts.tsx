import Link from "next/link";
import type { ReactNode } from "react";
import Thumb from "@/components/layout/Thumb";
import type { Circa } from "@/db/schema";

/* Small pieces the home page's sections share. They follow the rest of the site (the Thinkers index and
 * the thinker page): grid paper showing through, italic Garamond titles, Cinzel labels, vellum panels,
 * muted portraits and ink buttons. */

export const yearLabel = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;

/** `circa` marks the dates that are approximate. */
export function lifeYears(b: number, d: number, circa: Circa = ""): string {
  const from = `${circa ? "c. " : ""}${yearLabel(b)}`;
  if (b && d) return `${from} — ${circa === "both" ? "c. " : ""}${yearLabel(d)}`;
  return b ? `Born ${from}` : "";
}

const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

export const eyebrow = "font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400";
export const smallCaps = "font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400";
export const panel =
  "rounded-[4px] border border-zinc-950/7 dark:border-stone-100/8 bg-stone-50/78 dark:bg-stone-900/78";
export const muted = "saturate-[.55] contrast-[1.02]";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";

export const textLink = `font-cinzel text-[10.5px] tracking-[0.2em] uppercase text-zinc-700 dark:text-stone-300 underline decoration-zinc-950/20 dark:decoration-stone-100/25 underline-offset-[6px] transition-[color,text-decoration-color] duration-200 hover:text-zinc-950 dark:hover:text-stone-100 hover:decoration-current inline-flex items-center min-h-11 rounded-[2px] ${focusRing}`;

export const solidButton = `inline-flex items-center justify-center gap-3 min-h-[46px] px-[26px] rounded-[2px] bg-zinc-950 text-stone-50 dark:bg-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline shadow-[0_8px_32px_rgba(9,9,11,0.2),0_2px_8px_rgba(9,9,11,0.1)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-800 dark:hover:bg-stone-300 ${focusRing}`;

const outline = `inline-flex items-center justify-center gap-[9px] min-h-[46px] rounded-[2px] border border-zinc-950/15 dark:border-stone-100/18 bg-stone-50/60 dark:bg-stone-900/60 text-zinc-900 dark:text-stone-200 no-underline transition-[background-color,border-color] duration-200 hover:bg-stone-50 dark:hover:bg-stone-900 hover:border-zinc-950/28 dark:hover:border-stone-100/30 ${focusRing}`;

/** The outlined partner of solidButton: same lettering, so the two read as a pair. */
export const ghostButton = `${outline} px-5 py-2 text-center font-cinzel text-[11.5px] leading-normal tracking-[0.22em] uppercase`;

/** The outlined button of forms and account pages, in the plain interface font. */
export const formGhostButton = `${outline} px-4 font-sans text-sm`;

/** A thinker's portrait in a circle, or their initial on a paper medal when there is no portrait. */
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
  return avatarUrl ? (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full bg-zinc-900 shadow-[0_0_0_1px_rgba(9,9,11,0.1)] ${className}`}
      style={{ width: px, height: px }}
    >
      <Thumb src={avatarUrl} alt="" px={px} className={`object-cover object-[50%_20%] ${muted}`} />
    </span>
  ) : (
    <span
      aria-hidden="true"
      className={`relative grid place-items-center shrink-0 rounded-full bg-[#f1efea] dark:bg-stone-800 font-serif italic text-zinc-700 dark:text-stone-300 shadow-[inset_0_0_0_3px_#f1efea,inset_0_0_0_4px_rgba(9,9,11,0.14),0_0_0_1px_rgba(9,9,11,0.25)] dark:shadow-[inset_0_0_0_3px_#292524,inset_0_0_0_4px_rgba(250,250,249,0.14),0_0_0_1px_rgba(250,250,249,0.2)] ${className}`}
      style={{ width: px, height: px, fontSize: px * 0.44 }}
    >
      {initial(name)}
    </span>
  );
}

/** A section of the home page, headed the way the Thinkers index heads an era: a numeral, the title,
 *  a rule, and where to go for all of it. */
export function HomeSection({
  id,
  numeral,
  kicker,
  title,
  lede,
  links = [],
  children,
}: {
  id: string;
  numeral: string;
  kicker: string;
  title: string;
  lede: ReactNode;
  links?: { href: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="overflow-x-clip py-[clamp(3.5rem,7vw,6.5rem)]">
      <div className="page-container">
        <header className="mb-[clamp(1.75rem,3.2vw,2.75rem)]">
          <div className="flex items-center gap-3 sm:gap-[18px]">
            <span
              aria-hidden="true"
              className="flex-none grid place-items-center size-[42px] border border-zinc-950/16 dark:border-stone-100/20 rounded-full font-cinzel text-[12.5px] tracking-[0.06em] text-zinc-700 dark:text-stone-300 bg-stone-50/70 dark:bg-stone-900/70"
            >
              {numeral}
            </span>
            <span className={`${eyebrow} whitespace-nowrap`}>{kicker}</span>
            <span aria-hidden="true" className="flex-1 h-px min-w-6 bg-zinc-950/12 dark:bg-stone-100/12" />
            {links.length > 0 && (
              <nav aria-label={`More: ${title}`} className="hidden lg:flex flex-wrap justify-end gap-x-6">
                {links.map((l) => (
                  <Link key={l.href} href={l.href} className={textLink}>
                    {l.label}
                  </Link>
                ))}
              </nav>
            )}
          </div>
          <h2
            id={`${id}-title`}
            className="mt-5 mb-0 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.1rem,4vw,3.75rem)] leading-[1] tracking-[-0.02em] max-w-[22ch]"
          >
            {title}
          </h2>
          <p className="mt-4 mb-0 max-w-[56ch] font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300">
            {lede}
          </p>
          {links.length > 0 && (
            <nav aria-label={`More: ${title}`} className="lg:hidden mt-2 flex flex-wrap gap-x-6">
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
