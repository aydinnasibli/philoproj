"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ArrowRight, Check, X } from "lucide-react";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import type { SchoolMember, SchoolWithPhilosophers } from "@/lib/types";
import { TAKE_AWAY } from "./readingNotes";
import Thumb from "@/components/layout/Thumb";

type Props = {
  /** The school the reader wants to understand. */
  target: SchoolWithPhilosophers;
  /** What to read, oldest first, ending with the target itself. */
  steps: SchoolWithPhilosophers[];
  /** Thinker pages the reader has opened; null when signed out. */
  viewed: Set<string> | null;
  onClose: () => void;
  onOpenChapter: (id: string) => void;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const sectionLabel = "font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400";

/** Up to three thinkers to read for a school: its key thinkers, or else its first members. */
const thinkersOf = (s: SchoolWithPhilosophers): SchoolMember[] =>
  (s.keyThinkers.length ? s.keyThinkers : s.philosophers).slice(0, 3);

/** A reading order for one school, in the same shell as the chapter panel. */
export default function ReadingOrderPanel({ target, steps, viewed, onClose, onOpenChapter }: Props) {
  const isMobile = useIsMobile() ?? false;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const before = steps.length - 1;
  const all = steps.flatMap(thinkersOf);
  const read = viewed ? all.filter((p) => viewed.has(p._id)).length : 0;
  const next = all.find((p) => !viewed?.has(p._id));

  return (
    <aside
      key={target._id}
      data-panel="true"
      role="dialog"
      aria-modal="false"
      aria-label={`What to read before ${target.title}`}
      className={`animate-fade-in fixed z-60 overflow-y-auto overflow-x-hidden bg-stone-50 dark:bg-stone-900 ${
        isMobile
          ? "inset-x-0 bottom-0 max-h-[88vh] rounded-t-2xl border-t border-zinc-950/10 dark:border-stone-100/10 shadow-[0_-12px_60px_rgba(17,21,26,0.18)]"
          : "right-0 top-0 bottom-0 w-[420px] border-l border-zinc-950/8 dark:border-stone-100/8 shadow-[0_8px_28px_rgba(17,21,26,0.08)] dark:shadow-[0_8px_28px_rgba(0,0,0,0.3)]"
      }`}
    >
      <div className="relative px-6 md:px-[38px] pt-[30px] md:pt-[34px] pb-14">
        <button
          onClick={onClose}
          aria-label="Close panel"
          className="touch-target absolute top-[18px] right-[18px] w-9 h-9 rounded-full grid place-items-center border border-zinc-200 dark:border-zinc-700 bg-transparent text-slate-500 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:text-zinc-950 dark:hover:text-stone-100"
        >
          <X size={16} aria-hidden="true" />
        </button>

        <span className="inline-block font-cinzel text-[10px] tracking-[0.18em] uppercase text-slate-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 rounded-full px-3 py-1">
          What to read first
        </span>
        <h2 className="font-serif italic font-medium text-[40px] leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-3 pr-10">
          To understand {target.title}
        </h2>
        <p className="font-serif text-[17px] leading-[1.55] text-zinc-700 dark:text-stone-300 mb-2">
          {before === 0
            ? "Nothing on this map comes before it. Start right here."
            : `Read ${before === 1 ? "this school" : `these ${before} schools`} first, oldest first. Each one is what the next was answering.`}
        </p>
        <p className="font-sans text-xs text-slate-500 dark:text-stone-400 mb-6">
          {viewed
            ? `You've opened ${read} of the ${all.length} thinkers on this list.`
            : "Sign in and the thinkers you open get ticked off here."}
        </p>

        <ol className="list-none m-0 p-0">
          {steps.map((s, i) => {
            const isTarget = s._id === target._id;
            return (
              <li key={s._id} className="relative flex gap-4 pb-6 last:pb-0">
                {/* The thread from one step to the next */}
                {i < steps.length - 1 && <i aria-hidden="true" className="absolute left-[13px] top-8 bottom-1 w-px bg-zinc-950/12 dark:bg-stone-100/12" />}
                <span className={`relative shrink-0 w-[27px] h-[27px] mt-0.5 rounded-full grid place-items-center font-cinzel text-[10.5px] ${
                  isTarget ? "bg-zinc-950 text-stone-50 dark:bg-stone-100 dark:text-zinc-950" : "border border-zinc-950/25 dark:border-stone-100/25 text-zinc-700 dark:text-stone-300"
                }`}>
                  {ROMAN[i] ?? i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  {isTarget && <div className={`${sectionLabel} mb-1`}>Then</div>}
                  <button
                    onClick={() => onOpenChapter(s._id)}
                    className="font-serif italic font-medium text-[21px] leading-tight text-zinc-950 dark:text-stone-100 cursor-pointer text-left hover:underline underline-offset-4 decoration-zinc-950/30 dark:decoration-stone-100/30"
                  >
                    {s.title}
                  </button>
                  <span className="ml-2 font-serif italic text-[13px] text-slate-500 dark:text-stone-400">{s.eraRange}</span>
                  <p className="mt-1 mb-2.5 font-serif text-[15.5px] leading-[1.5] text-zinc-700 dark:text-stone-300">
                    {TAKE_AWAY[s.slug] ?? s.tagline}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {thinkersOf(s).map((p) => {
                      const done = viewed?.has(p._id) ?? false;
                      return (
                        <Link
                          key={p._id}
                          href={`/philosophers/${p.slug}`}
                          className={`touch-target inline-flex items-center gap-2 h-8 pl-1 pr-3 rounded-full border font-serif text-[14.5px] no-underline transition-colors duration-200 ${
                            done
                              ? "border-zinc-950/10 dark:border-stone-100/10 text-slate-500 dark:text-stone-400"
                              : "border-zinc-950/15 dark:border-stone-100/15 bg-white dark:bg-stone-800 text-zinc-950 dark:text-stone-100 hover:border-zinc-950/35 dark:hover:border-stone-100/35"
                          }`}
                        >
                          <span className="relative w-6 h-6 shrink-0 rounded-full overflow-hidden grid place-items-center bg-zinc-900 dark:bg-stone-700 font-serif italic text-[11px] text-stone-50">
                            {p.avatarUrl ? <Thumb src={p.avatarUrl} alt="" px={24} className="object-cover grayscale" /> : p.name.charAt(0)}
                            {done && (
                              <span className="absolute inset-0 grid place-items-center bg-zinc-950/55">
                                <Check size={13} strokeWidth={2.4} className="text-stone-50" aria-label="opened" />
                              </span>
                            )}
                          </span>
                          {p.name}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {next && (
          <Link
            href={`/philosophers/${next.slug}`}
            className="mt-8 flex items-center justify-center gap-3 h-[46px] rounded-xs bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
          >
            {read ? "Continue with" : "Start with"} {next.name}
            <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
          </Link>
        )}
      </div>
    </aside>
  );
}
