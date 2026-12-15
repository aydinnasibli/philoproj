"use client";

import Image from "next/image";

export type HeroStarter = { slug: string; label: string; avatarUrl: string };

interface Props {
  onEnter: (slug: string | null) => void;
  thinkerCount: number;
  eraCount: number;
  starters: HeroStarter[];
  /** Fading out over the map. */
  leaving?: boolean;
}

/* The home title screen: its words are pressed into the paper (letterpress); each line rises in (0.9s, staggered),
 * and the whole screen fades away over the map when you enter. */
const RISE = "animate-[rise_0.9s_cubic-bezier(0.22,1,0.36,1)_both]";

export default function HeroOverlay({ onEnter, thinkerCount, eraCount, starters, leaving = false }: Props) {
  return (
    <div
      data-hero-overlay
      {...(leaving ? { "data-hero-leaving": "" } : undefined)}
      role="dialog"
      aria-label="Welcome"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center text-center cursor-default bg-[radial-gradient(ellipse_at_40%_50%,var(--color-stone-50)_0%,var(--color-stone-100)_55%,var(--color-stone-200)_100%)] dark:bg-[radial-gradient(ellipse_at_40%_50%,var(--color-stone-900)_0%,var(--color-stone-900)_55%,var(--color-stone-950)_100%)] transition-[opacity,visibility] duration-800 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        leaving ? "opacity-0 invisible" : ""
      }`}
    >
      <div className="relative max-w-[680px] px-6">
        <div
          className={`${RISE} letterpress mb-7 font-sans text-xs leading-[normal] font-semibold tracking-[0.3em] uppercase text-zinc-700 dark:text-zinc-300`}
          style={{ animationDelay: "0.2s" }}
        >
          A Living Map of Thought
        </div>

        <h1
          className={`${RISE} letterpress m-0 mb-7 font-serif font-medium italic leading-none tracking-[-0.02em] text-[clamp(48px,7vw,92px)] text-zinc-950/70 dark:text-stone-100/55`}
          style={{ animationDelay: "0.4s" }}
        >
          The Living<br />Manuscript
        </h1>

        <div
          className={`${RISE} flex items-center justify-center gap-3 mx-auto mb-7 max-w-[200px]`}
          style={{ animationDelay: "0.6s" }}
          aria-hidden="true"
        >
          <i className="flex-1 h-px bg-linear-to-r from-transparent to-zinc-600/35" />
          <b className="w-1.5 h-1.5 rounded-[9px] bg-zinc-500 opacity-80" />
          <i className="flex-1 h-px bg-linear-to-l from-transparent to-zinc-600/35" />
        </div>

        <p
          className={`${RISE} letterpress mx-auto mt-0 mb-12 max-w-[30em] font-serif italic text-[19px] leading-[1.75] text-zinc-700 dark:text-stone-300`}
          style={{ animationDelay: "0.8s" }}
        >
          Trace the lineage, ideas, and connections of history&rsquo;s greatest thinkers — from Socrates to Wittgenstein.
        </p>

        <button
          type="button"
          className={`${RISE} inline-flex items-center justify-center gap-3 h-[52px] px-10 rounded-xs border-0 bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase whitespace-nowrap cursor-pointer shadow-[0_8px_32px_rgba(9,9,11,0.2),0_2px_8px_rgba(9,9,11,0.1)] transition-colors duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-zinc-800 dark:hover:bg-stone-200`}
          style={{ animationDelay: "1s" }}
          onClick={() => onEnter(null)}
        >
          Enter the Network
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </button>

        {starters.length > 0 ? (
          <div
            className={`${RISE} flex flex-wrap justify-center items-center gap-x-2.5 gap-y-2 mt-[30px]`}
            style={{ animationDelay: "1.2s" }}
          >
            <span className="w-full mb-0.5 font-sans text-xs leading-[normal] font-medium tracking-[0.12em] uppercase text-zinc-600 dark:text-stone-400">or start with</span>
            {starters.map((s) => (
              <button
                key={s.slug}
                type="button"
                onClick={() => onEnter(s.slug)}
                className="relative inline-flex items-center gap-2 h-10 pl-1.5 pr-3.5 rounded-full after:absolute after:inset-x-0 after:-inset-y-0.5 after:content-[''] after:rounded-full border border-zinc-950/12 dark:border-stone-100/15 bg-stone-50/70 dark:bg-stone-900/60 font-serif text-[17px] leading-[normal] text-zinc-900 dark:text-stone-100 cursor-pointer transition-[border-color,background-color] duration-200 hover:border-zinc-950/35 hover:bg-stone-50 dark:hover:border-stone-100/35 dark:hover:bg-stone-900"
              >
                <span className="relative w-[26px] h-[26px] rounded-full overflow-hidden shrink-0 grid place-items-center bg-zinc-900 text-stone-50 font-serif italic text-[11px] shadow-[0_0_0_1px_rgba(9,9,11,0.1)]">
                  {s.avatarUrl
                    ? <Image src={s.avatarUrl} alt="" fill sizes="26px" className="object-cover saturate-[.55] contrast-[1.02]" />
                    : s.label.charAt(0)}
                </span>
                {s.label}
              </button>
            ))}
          </div>
        ) : (
          <div
            className={`${RISE} mt-[26px] font-sans text-xs font-medium tracking-[0.12em] uppercase text-zinc-600 dark:text-stone-400`}
            style={{ animationDelay: "1.2s" }}
          >
            {thinkerCount} {thinkerCount === 1 ? "Thinker" : "Thinkers"} · {eraCount} {eraCount === 1 ? "Era" : "Eras"} · Centuries of Thought
          </div>
        )}
      </div>

      <div
        className={`${RISE} letterpress absolute inset-x-0 bottom-[max(1.5rem,calc(4.5rem+env(safe-area-inset-bottom)))] md:bottom-10 px-6 font-serif italic text-sm leading-[normal] tracking-[0.02em] text-stone-600 dark:text-stone-400 [@media(max-height:760px)]:hidden`}
        style={{ animationDelay: "1.4s" }}
      >
        &ldquo;The unexamined life is not worth living.&rdquo; — Socrates
      </div>
    </div>
  );
}
