"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Strata, StrataEra } from "./strataScene";
import { Face, textLink } from "./parts";
import "./strata.css";

export type EraStrataItem = StrataEra & { description: string };

const STAGE = "(min-width: 768px) and (min-aspect-ratio: 1/1)";
const yl = (y: number) => (y < 0 ? `${-y} BC` : y < 1000 ? `AD ${y}` : `${y}`);
const span = (a: number, b: number) => `${yl(a)} — ${yl(b)}`;

function hasWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/* "Twenty-six centuries, in layers". On wide screens the era skyline lifts off the page into sheets of grid
 * paper whose height is their date (three.js, loaded when the section comes near), and scrolling moves a year
 * line down through them. The era list beside it is always readable and jumps to any era. On phones and
 * portrait tablets the same layers are flat sheets, newest on top, with the gaps between them sized by time. */
export default function EraStrata({ eras }: { eras: EraStrataItem[] }) {
  const newestFirst = [...eras].sort((a, b) => b.start - a.start);
  // Phones keep to eras with thinkers (and the main line), so the stack stays short.
  const flat = newestFirst.filter((e) => e.thinkers.length > 0 || e.tradition === "Western");
  const [current, setCurrent] = useState<string | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const labels = useRef<HTMLDivElement>(null);
  const scene = useRef<{ strata: Strata; jump: (slug: string) => void } | null>(null);

  useEffect(() => {
    const rm = matchMedia("(prefers-reduced-motion: reduce)");
    const stage = matchMedia(STAGE);
    let cancelled = false;
    let io: IntersectionObserver | null = null;
    let cleanup: (() => void) | null = null;

    const start = () => {
      if (cleanup || io || !stage.matches || !hasWebGL() || !track.current) return;
      io = new IntersectionObserver(
        async (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          io = null;
          const [{ createStrata }, { gsap }, { ScrollTrigger }] = await Promise.all([
            import("./strataScene"),
            import("gsap"),
            import("gsap/ScrollTrigger"),
          ]);
          if (cancelled || !host.current || !labels.current || !track.current) return;
          gsap.registerPlugin(ScrollTrigger);
          const strata = createStrata({ host: host.current, labels: labels.current, eras, reduce: rm.matches, onEra: setCurrent });
          let st: ScrollTrigger | null = null;
          if (!rm.matches) {
            st = ScrollTrigger.create({
              trigger: track.current,
              start: "top top",
              end: "bottom bottom",
              onUpdate: (self) => strata.setProgress(self.progress),
            });
            strata.setProgress(st.progress);
          }
          const jump = (slug: string) => {
            // Reduced motion: no scroll; the year line steps straight to the era.
            if (!st) return strata.setProgress(strata.progressFor(slug));
            window.scrollTo({ top: st.start + strata.progressFor(slug) * (st.end - st.start), behavior: "auto" });
          };
          scene.current = { strata, jump };
          cleanup = () => {
            st?.kill();
            strata.dispose();
            scene.current = null;
          };
        },
        { rootMargin: "900px 0px" },
      );
      io.observe(track.current);
    };

    start();
    stage.addEventListener("change", start);
    return () => {
      cancelled = true;
      stage.removeEventListener("change", start);
      io?.disconnect();
      cleanup?.();
    };
  }, [eras]);

  const choose = (slug: string) => {
    if (scene.current) scene.current.jump(slug);
    else setCurrent(slug);
  };

  return (
    <>
      {/* Wide screens: the era list beside the sheets, inside a tall track the stage sticks to. */}
      <div ref={track} className="relative hidden h-[340vh] stage:block motion-reduce:h-auto">
        <div className="sticky top-0 grid h-svh max-h-[1000px] grid-cols-[minmax(240px,320px)_minmax(0,1fr)] items-center gap-[clamp(48px,4.5vw,80px)]">
          <ol aria-label="Eras, newest first" className="m-0 list-none border-t border-zinc-950/10 p-0 dark:border-stone-100/12">
            {newestFirst.map((e) => {
              const n = e.thinkers.length;
              const on = current === e.slug;
              return (
                <li key={e.slug} className="border-b border-zinc-950/10 dark:border-stone-100/12">
                  <button
                    type="button"
                    onClick={() => choose(e.slug)}
                    aria-current={on ? "true" : undefined}
                    className="group relative grid w-full min-h-11 grid-cols-[1fr_auto] items-baseline gap-x-2.5 gap-y-0.5 py-2 pr-1 pl-3.5 text-left transition-colors duration-200 hover:bg-stone-50/70 dark:hover:bg-stone-900/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-y-2.5 left-0 w-0.5 origin-center bg-zinc-950 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-stone-100 ${on ? "scale-y-100" : "scale-y-0"}`}
                    />
                    <span className={`font-cinzel text-[11px] uppercase tracking-[0.16em] ${n ? (on ? "text-zinc-950 dark:text-stone-100" : "text-zinc-700 dark:text-stone-300") : "text-slate-400 dark:text-stone-500"}`}>
                      {e.title}
                    </span>
                    <span className="font-sans text-xs text-slate-500 dark:text-stone-400">{n ? `${n} ${n === 1 ? "thinker" : "thinkers"}` : "coming"}</span>
                    <span className="col-span-2 font-sans text-xs text-slate-500 dark:text-stone-400">
                      {span(e.start, e.end)}
                      {e.tradition !== "Western" && ` · ${e.tradition}`}
                    </span>
                  </button>
                  {on && (
                    <div className="pb-3 pl-3.5 pr-1">
                      <p className="m-0 font-serif text-[15.5px] leading-[1.45] text-zinc-800 dark:text-stone-300">
                        {e.description || "Coming to the map."}
                      </p>
                      {n > 0 && (
                        <Link href={`/philosophers#era-${e.slug}`} className={textLink}>
                          {n === 1 ? "Its thinker" : `Its ${n} thinkers`}
                        </Link>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
          <div ref={host} className="strata-host relative h-full">
            <div ref={labels} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" />
            <p className="absolute top-7 right-0 m-0 max-w-[250px] text-right font-sans text-[13px] leading-[1.45] text-slate-500 dark:text-stone-400">
              <b className="block font-serif text-[17px] font-medium italic text-zinc-900 dark:text-stone-100">Height is time.</b>
              Each sheet sits at the year its era began. Faces are the thinkers who lived in it.
            </p>
          </div>
        </div>
      </div>

      {/* Phones and portrait tablets: the same layers as flat sheets, newest on top, gaps sized by time. */}
      <ol aria-label="Eras, newest first" className="stage:hidden m-0 max-w-[720px] list-none p-0 [perspective:900px]">
        {flat.map((e, k) => {
          const older = flat[k + 1];
          const gap = older ? e.start - older.start : 0;
          const n = e.thinkers.length;
          return (
            <li key={e.slug}>
              <div
                className={`origin-bottom rounded-[3px] px-4 pt-3.5 pb-4 [transform:rotateX(9deg)] ${n ? "border border-zinc-950/9 bg-stone-50 shadow-[0_6px_18px_rgba(17,21,26,0.05)] dark:border-stone-100/10 dark:bg-stone-900" : "border border-dashed border-zinc-950/15 dark:border-stone-100/15"}`}
              >
                <div className="flex items-baseline justify-between gap-2.5">
                  <span className={`font-cinzel text-[11px] uppercase tracking-[0.14em] ${n ? "text-zinc-900 dark:text-stone-100" : "text-slate-400 dark:text-stone-500"}`}>
                    {e.title}
                  </span>
                  <span className="font-sans text-xs text-slate-500 dark:text-stone-400">{span(e.start, e.end)}</span>
                </div>
                {n > 0 ? (
                  <>
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {e.thinkers.slice(0, 18).map((t) => (
                        <Link key={t.slug} href={`/philosophers/${t.slug}`} aria-label={t.name} className="rounded-full">
                          <Face name={t.name} avatarUrl={t.avatarUrl} px={28} />
                        </Link>
                      ))}
                    </div>
                    <Link href={`/philosophers#era-${e.slug}`} className="mt-1.5 inline-flex min-h-11 items-center font-sans text-xs text-slate-500 underline decoration-zinc-950/20 underline-offset-4 dark:text-stone-400">
                      {n} {n === 1 ? "thinker" : "thinkers"}{n > 18 ? `, ${n - 18} more` : ""}
                    </Link>
                  </>
                ) : (
                  <p className="mt-1.5 mb-0 font-sans text-xs text-slate-500 dark:text-stone-400">Coming to the map</p>
                )}
              </div>
              {gap > 0 && (
                <span
                  className="ml-[22px] block border-l border-dashed border-zinc-950/20 pl-2.5 font-sans text-[11px] leading-[1.2] text-slate-500 dark:border-stone-100/20 dark:text-stone-400"
                  style={{ height: Math.min(46, Math.max(14, gap / 18)) }}
                >
                  {gap} years
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
