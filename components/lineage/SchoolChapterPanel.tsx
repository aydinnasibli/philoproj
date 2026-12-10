"use client";

import Image from "next/image";
import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import type { SchoolMember, SchoolWithPhilosophers } from "@/lib/types";

type Props = {
  school: SchoolWithPhilosophers | null;
  onClose: () => void;
  onNavigate: (id: string) => void;
};

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

function lifespan(p: SchoolMember): string {
  const b = p.birthYear, d = p.deathYear;
  if (b == null || d == null) return p.coreBranch;
  if (b < 0 && d < 0) return `${-b} – ${-d} BC`;
  if (b < 0) return `${-b} BC – AD ${d}`;
  return `${b} – ${d}`;
}

const sectionLabel = "font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400 mb-3";

export default function SchoolChapterPanel({ school, onClose, onNavigate }: Props) {
  const isMobile = useIsMobile() ?? false;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  if (!school) return null;

  const keyIds = new Set(school.keyThinkers.map((k) => k._id));
  const paragraphs = school.description.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  const relation = (title: string, list: SchoolWithPhilosophers["influencedBy"]) =>
    list.length > 0 && (
      <div className="mb-5.5">
        <h3 className={sectionLabel}>{title}</h3>
        <div className="flex flex-wrap gap-2">
          {list.map((s) => (
            <button
              key={s._id}
              onClick={() => onNavigate(s._id)}
              className="touch-target h-[34px] px-3.5 rounded-full border border-zinc-950/12 dark:border-stone-100/12 bg-white dark:bg-stone-800 font-serif italic text-[15px] text-zinc-950 dark:text-stone-100 cursor-pointer transition-colors duration-200 hover:border-zinc-950/30 dark:hover:border-stone-100/30"
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <aside
      key={school._id}
      data-panel="true"
      role="dialog"
      aria-modal="false"
      aria-label={`${school.title} — details`}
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
          {school.eraRange}
        </span>
        <h2 className="font-serif italic font-medium text-[44px] leading-none tracking-[-0.02em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-2 pr-10">
          {school.title}
        </h2>
        {school.tagline && (
          <p className="font-sans text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-400 dark:text-stone-500 mb-5">
            {school.tagline}
          </p>
        )}

        <div className="mb-6">
          {paragraphs.map((p, i) => (
            <p key={i} className="font-serif text-[17px] leading-[1.65] text-zinc-800 dark:text-stone-300 mt-0 mb-3 last:mb-0">{p}</p>
          ))}
        </div>

        {school.coreIdeas.length > 0 && (
          <div className="mb-6.5">
            <h3 className={sectionLabel}>Core ideas</h3>
            <ol className="list-none m-0 p-0">
              {school.coreIdeas.map((idea, i) => (
                <li key={i} className="flex gap-3.5 py-2.5 border-t border-stone-200/70 dark:border-stone-800 font-serif text-base leading-[1.45] text-zinc-950 dark:text-stone-100">
                  <span className="w-[22px] shrink-0 pt-[3px] font-cinzel text-[11px] text-zinc-400 dark:text-stone-500">{ROMAN[i] ?? i + 1}</span>
                  {idea}
                </li>
              ))}
            </ol>
          </div>
        )}

        {school.philosophers.length > 0 && (
          <div className="mb-6">
            <h3 className={sectionLabel}>Thinkers</h3>
            <div className="flex flex-col">
              {school.philosophers.map((p) => (
                <Link
                  key={p._id}
                  href={`/philosophers/${p.slug}`}
                  className="group flex items-center gap-3 py-2 no-underline"
                >
                  <span className="relative w-10 h-10 shrink-0 rounded-full overflow-hidden grid place-items-center bg-zinc-900 dark:bg-stone-700 font-serif italic text-lg text-stone-50">
                    {p.avatarUrl
                      ? <Image src={p.avatarUrl} alt="" fill sizes="40px" className="object-cover grayscale" />
                      : p.name.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-serif font-medium text-[17px] text-zinc-950 dark:text-stone-100 group-hover:underline underline-offset-4 decoration-zinc-950/30 dark:decoration-stone-100/30">
                      {p.name}
                    </span>
                    <span className="block font-sans text-xs text-slate-500 dark:text-stone-400">
                      {lifespan(p)}{keyIds.has(p._id) ? " · Key thinker" : ""}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {relation("Grew out of", school.influencedBy)}
        {relation("Led to", school.influencedTo)}

        <Link
          href={`/schools/${school.slug}`}
          className="mt-2 flex items-center justify-center gap-3 h-[46px] rounded-xs bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
        >
          Read the chapter
          <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
        </Link>
      </div>
    </aside>
  );
}
