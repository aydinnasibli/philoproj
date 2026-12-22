"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState, useCallback, useEffect, useMemo } from "react";
import { BookOpen, Sparkle } from "lucide-react";
import type { LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import { MyMapButton, MyMapStatus, useMyMap } from "@/components/map-panel/MyMap";
import MapPanel from "@/components/map-panel/MapPanel";
import { getViewedPhilosopherIds } from "@/app/progress/actions";
import { lastName } from "@/lib/thinker-names";
import { buildEdges, readingOrder } from "./reading-order";

const QuizOverlay = dynamic(() => import("./QuizOverlay"), { ssr: false });
const ReadingOrderPanel = dynamic(() => import("./ReadingOrderPanel"), { ssr: false });

const pill = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 font-sans text-[13px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-700 dark:focus-visible:outline-zinc-400";
const pillOff = "border-zinc-950/18 bg-stone-50/90 text-zinc-900 dark:border-stone-100/18 dark:bg-stone-900/90 dark:text-stone-100";
const pillOn = "border-transparent bg-zinc-900 text-stone-50 dark:bg-stone-100 dark:text-zinc-950";

type Props = { schools: SchoolWithPhilosophers[]; nodes: LineageNode[] };

export default function LineageMobileView({ schools, nodes }: Props) {
  const sorted = [...schools].sort(
    (a, b) => (a.startYear ?? Infinity) - (b.startYear ?? Infinity)
  );

  const map = useMyMap(nodes);
  const [selected, setSelected] = useState<SchoolWithPhilosophers | null>(null);

  const [quiz, setQuiz] = useState(false);
  /** "What to read first" is on: the next school tapped shows its reading order. */
  const [picking, setPicking] = useState(false);
  const [readFor, setReadFor] = useState<SchoolWithPhilosophers | null>(null);
  const [viewed, setViewed] = useState<Set<string> | null>(null);
  const steps = useMemo(
    () => (readFor ? readingOrder(readFor._id, buildEdges(schools), new Map(schools.map((s) => [s._id, s]))) : []),
    [readFor, schools],
  );
  const startPicking = () => {
    setPicking((on) => !on);
    if (!viewed) getViewedPhilosopherIds().then((ids) => ids && setViewed(new Set(ids))).catch(() => {});
  };
  const pick = (school: SchoolWithPhilosophers) => (picking ? setReadFor(school) : setSelected(school));

  // Lock body scroll while panel is open
  const covered = !!selected || !!readFor || quiz;
  useEffect(() => {
    document.body.style.overflow = covered ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [covered]);

  const onNavigate = useCallback(
    (id: string) => setSelected(schools.find(s => s._id === id) ?? null),
    [schools, setSelected]
  );

  return (
    // <main> already starts below the fixed top bar, so no extra top padding here.
    <div className="min-h-page parchment-bg pb-24">
      {/* Page header */}
      <div className="pt-7 pb-6 text-center px-6">
        <div className="font-cinzel text-[0.6rem] tracking-widest uppercase text-slate-500 dark:text-stone-400 mb-2">
          World Philosophy
        </div>
        <h1 className="font-serif text-[1.6rem] font-medium text-zinc-950 dark:text-stone-100 tracking-[-0.02em] leading-snug">
          The Living Lineage
        </h1>
        <p className="font-serif italic text-sm text-slate-500 dark:text-stone-400 mt-2.5 max-w-[300px] mx-auto leading-relaxed">
          {picking ? "Tap the school you want to understand, and see what to read before it." : "Tap a school to see its thinkers, its ideas and what grew out of it."}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button type="button" className={`${pill} ${pillOff}`} onClick={() => setQuiz(true)}>
            <Sparkle size={15} strokeWidth={1.6} aria-hidden="true" />
            Find my school
          </button>
          <button type="button" aria-pressed={picking} className={`${pill} ${picking ? pillOn : pillOff}`} onClick={startPicking}>
            <BookOpen size={15} strokeWidth={1.6} aria-hidden="true" />
            What to read first
          </button>
          <MyMapButton map={map} className="h-11 px-4 text-[13px]" />
          <MyMapStatus map={map} />
        </div>
      </div>

      {/* Timeline */}
      <div className="relative px-4 max-w-sm mx-auto">
        {/* Vertical connector */}
        <div className="absolute left-[35px] top-3 bottom-3 w-px bg-zinc-950/8 dark:bg-stone-100/8" />

        <div className="flex flex-col gap-3">
          {sorted.map((school, i) => (
            <div key={school._id} className="animate-fade-up" style={{ animationDelay: `${0.08 + i * 0.065}s` }}>
              <button
                onClick={() => pick(school)}
                aria-label={picking ? `What to read before ${school.title}` : `Explore ${school.title}`}
                className={`w-full text-left flex items-start gap-3 group transition-opacity duration-300 ${map.mine && !school.philosophers.some((p) => map.mine!.has(p.slug)) ? "opacity-35" : ""} focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-500 focus-visible:ring-offset-2 rounded-xl`}
              >
                {/* Timeline node */}
                <div className="shrink-0 flex flex-col items-center pt-[18px] w-8">
                  <div className="w-2 h-2 rounded-full border-[1.5px] border-zinc-950/25 dark:border-stone-100/25 bg-stone-100 dark:bg-stone-900 group-active:border-zinc-950/70 dark:group-active:border-stone-100/70 transition-colors duration-150" />
                </div>

                {/* Card */}
                <div className="flex-1 min-w-0 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-stone-50/90 dark:bg-stone-900/90 px-4 py-3.5 shadow-[0_1px_4px_rgba(17,21,26,0.04)] transition-[border-color,background,box-shadow] duration-200 group-active:border-zinc-300 dark:group-active:border-zinc-700 group-active:shadow-[0_2px_8px_rgba(17,21,26,0.08)]">

                  {/* Era badge + arrow */}
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-cinzel text-[0.55rem] tracking-widest uppercase text-slate-500 dark:text-stone-400 bg-zinc-950/[0.045] dark:bg-stone-100/[0.045] border border-zinc-200 dark:border-zinc-700 px-2 py-[3px] rounded-[3px]">
                      {school.eraRange}
                    </div>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-zinc-950/20 dark:text-stone-100/20 shrink-0">
                      <path d="M5 12h14M12 5l7 7-7 7" />
                    </svg>
                  </div>

                  {/* Title */}
                  <div className="font-serif text-[1rem] font-medium text-zinc-950 dark:text-stone-100 leading-snug mb-1.5">
                    {school.title}
                  </div>

                  {/* Description teaser */}
                  {school.description && (
                    <p className="font-serif text-xs text-slate-500 dark:text-stone-400 leading-relaxed line-clamp-2 mb-3">
                      {school.tagline ?? school.description}
                    </p>
                  )}

                  {/* Key thinker avatars + names */}
                  {school.keyThinkers.length > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="flex -space-x-1.5">
                        {school.keyThinkers.slice(0, 4).map(p => (
                          <div
                            key={p._id}
                            className="relative w-[22px] h-[22px] rounded-full overflow-hidden border border-stone-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 shrink-0"
                          >
                            {p.avatarUrl ? (
                              <Image
                                src={p.avatarUrl}
                                alt={p.name}
                                fill
                                sizes="22px"
                                className="object-cover filter-[grayscale(0.55)]"
                              />
                            ) : (
                              <span className="absolute inset-0 flex items-center justify-center font-serif text-[9px] text-slate-500 dark:text-stone-400">
                                {p.name[0]}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                      <span className="font-sans text-[10px] text-slate-500 dark:text-stone-400 truncate">
                        {school.keyThinkers
                          .slice(0, 3)
                          .map(lastName)
                          .join(", ")}
                        {school.keyThinkers.length > 3
                          ? ` +${school.keyThinkers.length - 3}`
                          : ""}
                      </span>
                    </div>
                  )}
                </div>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Backdrop */}
      {(selected || readFor) && (
        <div
          className="animate-fade-in fixed inset-0 z-[55] bg-zinc-950/25 dark:bg-zinc-950/40"
          onClick={() => { setSelected(null); setReadFor(null); }}
        />
      )}

      <MapPanel
        open={selected ? { kind: "school", id: selected._id } : null}
        mapKind="school"
        nodes={nodes}
        schools={schools}
        onOpen={onNavigate}
        onClose={() => setSelected(null)}
      />

      {readFor && (
        <ReadingOrderPanel
          target={readFor}
          steps={steps}
          viewed={viewed}
          onClose={() => setReadFor(null)}
          onOpenChapter={(id) => { setReadFor(null); onNavigate(id); }}
        />
      )}
      {quiz && (
        <QuizOverlay
          onClose={() => setQuiz(false)}
          onResult={(key) => {
            setQuiz(false);
            setSelected(schools.find((s) => s._id === key || `school-${s.slug}` === key) ?? null);
          }}
        />
      )}
    </div>
  );
}
