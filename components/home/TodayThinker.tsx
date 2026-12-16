"use client";

import Image from "next/image";
import Link from "next/link";
import { useThinkerOfDay } from "@/lib/thinker-of-day";
import { lastName } from "@/lib/thinker-names";
import { ghostButton, lifeYears, solidButton } from "./parts";

export type TodayItem = {
  slug: string;
  name: string;
  avatarUrl: string;
  hookQuote: string;
  shortSummary: string;
  birthYear: number;
  deathYear: number;
  eraTitle: string;
  coreBranch: string;
};

/* One thinker a day, the same for everyone (picked from the date in the browser, so the page stays
 * prerendered). Until the date is known, the section keeps its shape with an empty frame. */
export default function TodayThinker({ thinkers }: { thinkers: TodayItem[] }) {
  const { node: t } = useThinkerOfDay(thinkers);
  const call = t ? lastName(t) : "";

  return (
    <section
      aria-labelledby="today-title"
      className="border-t border-zinc-950/8 dark:border-stone-100/10 bg-stone-100 dark:bg-[#141210] py-[clamp(4rem,9vw,8rem)]"
    >
      <div className="page-container grid items-center gap-[clamp(2rem,5vw,6rem)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="relative mx-auto w-full max-w-[30rem] aspect-[4/5] overflow-hidden rounded-[2px] bg-stone-200 dark:bg-stone-800">
          {t?.avatarUrl && (
            <Image
              key={t.slug}
              src={t.avatarUrl}
              alt={`Portrait of ${t.name}`}
              fill
              sizes="(min-width: 768px) 30rem, 90vw"
              className="object-cover object-[50%_25%] animate-fade-in"
            />
          )}
        </div>

        <div className="min-w-0">
          <h2 id="today-title" className="m-0 font-cinzel text-[0.7rem] tracking-[0.18em] uppercase text-zinc-500 dark:text-stone-400">
            Today&rsquo;s thinker
          </h2>
          {t ? (
            <div className="animate-fade-in">
              <p className="mt-5 mb-0 font-serif font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.4rem,5.4vw,5rem)] leading-[0.95] tracking-[-0.03em]">
                {t.name}
              </p>
              <p className="mt-3 mb-0 font-sans text-sm text-zinc-500 dark:text-stone-400">
                {[lifeYears(t.birthYear, t.deathYear), t.eraTitle, t.coreBranch].filter(Boolean).join(", ")}
              </p>
              <blockquote className="mt-[clamp(1.75rem,3.5vw,3rem)] mb-0 mx-0 max-w-[24ch] font-serif italic text-zinc-950 dark:text-stone-100 text-[clamp(1.6rem,3vw,2.6rem)] leading-[1.18] tracking-[-0.01em]">
                &ldquo;{t.hookQuote}&rdquo;
              </blockquote>
              {t.shortSummary && (
                <p className="mt-6 mb-0 max-w-[60ch] font-sans text-[0.975rem] leading-[1.7] text-zinc-600 dark:text-stone-400">
                  {t.shortSummary}
                </p>
              )}
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href={`/philosophers/${t.slug}`} className={solidButton}>
                  Read about {call}
                </Link>
                <Link href={`/dialogue?with=${encodeURIComponent(t.slug)}`} className={ghostButton}>
                  Ask {call} a question
                </Link>
              </div>
            </div>
          ) : (
            <div aria-hidden="true" className="min-h-[22rem]" />
          )}
        </div>
      </div>
    </section>
  );
}
