"use client";

import Image from "next/image";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { useThinkerOfDay } from "@/lib/thinker-of-day";
import { lastName } from "@/lib/thinker-names";
import { eyebrow, ghostButton, lifeYears, muted, panel, smallCaps, solidButton } from "./parts";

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
 * prerendered). Until the date is known, the panel keeps its shape with an empty frame. */
export default function TodayThinker({ thinkers }: { thinkers: TodayItem[] }) {
  const { node: t } = useThinkerOfDay(thinkers);
  const call = t ? lastName(t) : "";

  return (
    <section aria-labelledby="today-title" className="pt-[clamp(3.5rem,7vw,6.5rem)]">
      <div className="page-container">
        <div
          className={`${panel} grid items-center gap-[clamp(1.75rem,4vw,4.5rem)] p-[clamp(1.25rem,2.6vw,2.75rem)] md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]`}
        >
          <div className="relative mx-auto w-full max-w-[26rem] aspect-[4/5] overflow-hidden rounded-[3px] border border-zinc-950/7 dark:border-stone-100/8 bg-[radial-gradient(ellipse_80%_70%_at_50%_42%,#fbfbfa_0%,#ecebe8_70%,#e4e2df_100%)] dark:bg-[radial-gradient(ellipse_80%_70%_at_50%_42%,#292524_0%,#1c1917_80%)]">
            {t?.avatarUrl && (
              <Image
                key={t.slug}
                src={t.avatarUrl}
                alt={`Portrait of ${t.name}`}
                fill
                sizes="(min-width: 768px) 26rem, 90vw"
                className={`object-cover object-[50%_25%] animate-fade-in ${muted}`}
              />
            )}
          </div>

          <div className="min-w-0">
            <h2 id="today-title" className={`m-0 ${eyebrow}`}>
              Today&rsquo;s thinker
            </h2>
            {t ? (
              <div className="animate-fade-in">
                <p className="mt-4 mb-0 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.4rem,5vw,4.75rem)] leading-[0.95] tracking-[-0.03em]">
                  {t.name}
                </p>
                <p className="mt-3 mb-0 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-[13px] text-slate-500 dark:text-stone-400">
                  <span>{lifeYears(t.birthYear, t.deathYear)}</span>
                  {t.eraTitle && <span className="font-cinzel text-[10.5px] tracking-[0.16em] uppercase">{t.eraTitle}</span>}
                  {t.coreBranch && <span className={smallCaps}>{t.coreBranch}</span>}
                </p>
                <blockquote className="mt-[clamp(1.5rem,3vw,2.5rem)] mb-0 mx-0 max-w-[26ch] font-serif italic text-zinc-950 dark:text-stone-100 text-[clamp(1.5rem,2.6vw,2.4rem)] leading-[1.2] tracking-[-0.01em]">
                  &ldquo;{t.hookQuote}&rdquo;
                </blockquote>
                {t.shortSummary && (
                  <p className="mt-5 mb-0 max-w-[60ch] font-serif text-[clamp(17px,1.2vw,19px)] leading-[1.6] text-zinc-700 dark:text-stone-300">
                    {t.shortSummary}
                  </p>
                )}
                <div className="mt-7 flex flex-wrap gap-3">
                  <Link href={`/philosophers/${t.slug}`} className={solidButton}>
                    Read about {call}
                  </Link>
                  <Link href={`/dialogue?with=${encodeURIComponent(t.slug)}`} className={ghostButton}>
                    <MessageSquare size={16} strokeWidth={1.6} aria-hidden="true" className="text-slate-500 dark:text-stone-400" />
                    Ask {call} a question
                  </Link>
                </div>
              </div>
            ) : (
              <div aria-hidden="true" className="min-h-[22rem]" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
