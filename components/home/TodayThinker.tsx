"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useThinkerOfDay } from "@/lib/thinker-of-day";
import { lastName } from "@/lib/thinker-names";
import type { Circa } from "@/db/schema";
import { eyebrow, ghostButton, lifeYears, muted, smallCaps, solidButton } from "./parts";
import Thumb from "@/components/layout/Thumb";

export type TodayLink = { slug: string; name: string; avatarUrl: string; kind: "taught" | "influenced" };

export type TodayItem = {
  slug: string;
  name: string;
  avatarUrl: string;
  hookQuote: string;
  shortSummary: string;
  birthYear: number;
  deathYear: number;
  circa: Circa;
  eraTitle: string;
  coreBranch: string;
  /** Who taught or influenced them, strongest and oldest first. */
  learnedFrom: TodayLink[];
  /** Whom they taught or influenced. */
  passedOn: TodayLink[];
};

const SHOWN = 6;
const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

function Tile({ t, big = false }: { t: { slug: string; name: string; avatarUrl: string }; big?: boolean }) {
  const w = big ? 52 : 36;
  const h = big ? 65 : 45;
  return (
    <Link
      href={`/philosophers/${t.slug}`}
      aria-label={t.name}
      title={t.name}
      data-tile
      className="relative block shrink-0 overflow-hidden rounded-[2px] bg-zinc-800 shadow-[0_0_0_1px_rgba(9,9,11,0.12)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
      style={{ width: w, height: h }}
    >
      {t.avatarUrl ? (
        <Thumb src={t.avatarUrl} alt="" px={w} className={`object-cover object-[50%_20%] ${muted}`} />
      ) : (
        <span aria-hidden="true" className="grid size-full place-items-center bg-[#f1efea] font-serif italic text-zinc-700 dark:bg-stone-800 dark:text-stone-300" style={{ fontSize: w * 0.5 }}>
          {initial(t.name)}
        </span>
      )}
    </Link>
  );
}

/* Learned from → today's thinker → passed on to, with a thread for each link: solid for taught, fine for
 * influenced. The threads draw in when the map comes into view: first what came in, then what went out. */
function ThreadMap({ t }: { t: TodayItem }) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<{ d: string; side: "in" | "out"; taught: boolean }[]>([]);
  const ins = t.learnedFrom.slice(0, SHOWN);
  const outs = t.passedOn.slice(0, SHOWN);
  const moreIn = t.learnedFrom.length - ins.length;
  const moreOut = t.passedOn.length - outs.length;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const draw = () => {
      const b = el.getBoundingClientRect();
      const centre = el.querySelector<HTMLElement>("[data-centre] [data-tile]");
      if (!centre) return;
      const c = centre.getBoundingClientRect();
      const cy = c.top - b.top + c.height / 2;
      const next: typeof paths = [];
      el.querySelectorAll<HTMLElement>("[data-side] [data-tile]").forEach((tile, i) => {
        const r = tile.getBoundingClientRect();
        const side = tile.closest<HTMLElement>("[data-side]")!.dataset.side as "in" | "out";
        const y = r.top - b.top + r.height / 2;
        const x0 = side === "in" ? r.right - b.left : c.right - b.left + 2;
        const x1 = side === "in" ? c.left - b.left - 2 : r.left - b.left;
        const y0 = side === "in" ? y : cy;
        const y1 = side === "in" ? cy : y;
        const mx = (x0 + x1) / 2;
        const link = (side === "in" ? ins : outs)[side === "in" ? i : i - ins.length];
        next.push({ d: `M${x0},${y0} C${mx},${y0} ${mx},${y1} ${x1},${y1}`, side, taught: link?.kind === "taught" });
      });
      setPaths(next);
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
    // The tiles are fixed for the day; redraw only on resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [t.slug]);

  // Draw-in, once, when the map is on screen. Reduced motion: the threads are simply there.
  useEffect(() => {
    const el = box.current;
    const s = svg.current;
    if (!el || !s || !paths.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    let kill: (() => void) | null = null;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger);
      const ps = [...s.querySelectorAll<SVGPathElement>("path")];
      if (ps.some((p) => p.dataset.drawn)) return;
      const ctx = gsap.context(() => {
        ps.forEach((p) => {
          const L = p.getTotalLength();
          gsap.set(p, { strokeDasharray: L, strokeDashoffset: L });
        });
        const tl = gsap.timeline({
          scrollTrigger: { trigger: el, start: "top 85%", once: true },
          onComplete: () => ps.forEach((p) => {
            p.dataset.drawn = "1";
            gsap.set(p, { clearProps: "strokeDasharray,strokeDashoffset" });
          }),
        });
        // A thinker may have no threads on one side; GSAP warns on an empty target.
        const ins = ps.filter((p) => p.dataset.side === "in");
        const outs = ps.filter((p) => p.dataset.side === "out");
        if (ins.length) tl.to(ins, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", stagger: 0.06 });
        tl.fromTo(el.querySelector("[data-centre] [data-tile]"), { scale: 0.85 }, { scale: 1, duration: 0.5, ease: "expo.out" }, ins.length ? "-=0.2" : 0);
        if (outs.length) tl.to(outs, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", stagger: 0.06 }, "-=0.3");
      }, el);
      kill = () => ctx.revert();
    });
    return () => {
      alive = false;
      kill?.();
    };
  }, [paths]);

  if (!ins.length && !outs.length) return null;
  return (
    <div ref={box} className="relative mt-7 max-w-[640px]">
      <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible text-zinc-900 dark:text-stone-200">
        {paths.map((p, i) => (
          <path
            key={i}
            d={p.d}
            data-side={p.side}
            fill="none"
            stroke="currentColor"
            strokeOpacity={p.taught ? 0.8 : 0.32}
            strokeWidth={p.taught ? 1.6 : 1}
          />
        ))}
      </svg>
      <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-[clamp(28px,6vw,90px)]">
        <div data-side="in" className="min-w-0">
          <p className={`m-0 mb-2 whitespace-nowrap ${smallCaps}`}>Learned from{moreIn > 0 && ` · +${moreIn}`}</p>
          <ul aria-label={`${t.name} learned from`} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {ins.map((l) => (
              <li key={l.slug}>
                <Tile t={l} />
              </li>
            ))}
          </ul>
          {!ins.length && <p className="m-0 font-sans text-xs text-slate-500 dark:text-stone-400">No teachers on the map</p>}
        </div>
        <div data-centre>
          <Tile t={t} big />
        </div>
        <div data-side="out" className="min-w-0">
          <p className={`m-0 mb-2 whitespace-nowrap ${smallCaps}`}>Passed on to{moreOut > 0 && ` · +${moreOut}`}</p>
          <ul aria-label={`${t.name} passed on to`} className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {outs.map((l) => (
              <li key={l.slug}>
                <Tile t={l} />
              </li>
            ))}
          </ul>
          {!outs.length && <p className="m-0 font-sans text-xs text-slate-500 dark:text-stone-400">No heirs on the map yet</p>}
        </div>
      </div>
      <p className="mt-3 mb-0 font-sans text-xs text-slate-500 dark:text-stone-400">Solid threads: taught. Fine threads: influenced.</p>
    </div>
  );
}

/* One thinker a day, the same for everyone (picked from the date in the browser, so the page stays
 * prerendered). Until the date is known, the section keeps its shape with an empty frame. */
export default function TodayThinker({ thinkers, numeral }: { thinkers: TodayItem[]; numeral: string }) {
  const { node: t } = useThinkerOfDay(thinkers);
  const call = t ? lastName(t) : "";
  const links = t ? t.learnedFrom.length + t.passedOn.length : 0;

  return (
    <section aria-labelledby="today-title" className="overflow-x-clip py-[clamp(3.5rem,7vw,6.5rem)]">
      <div className="page-container">
        <div className="mb-[clamp(1.75rem,3.2vw,2.75rem)] flex items-center gap-3 sm:gap-[18px]">
          <span
            aria-hidden="true"
            className="grid size-[42px] flex-none place-items-center rounded-full border border-zinc-950/16 bg-stone-50/70 font-cinzel text-[12.5px] tracking-[0.06em] text-zinc-700 dark:border-stone-100/20 dark:bg-stone-900/70 dark:text-stone-300"
          >
            {numeral}
          </span>
          <h2 id="today-title" className={`m-0 whitespace-nowrap ${eyebrow}`}>
            Today&rsquo;s thinker
          </h2>
          <span aria-hidden="true" className="h-px min-w-6 flex-1 bg-zinc-950/12 dark:bg-stone-100/12" />
        </div>

        <div className="grid items-center gap-[clamp(1.75rem,4vw,4rem)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[440px] overflow-hidden rounded-[2px] bg-[#e7e5e4] shadow-[0_0_0_1px_rgba(9,9,11,0.08)] dark:bg-stone-800">
            {t?.avatarUrl && (
              <Image
                key={t.slug}
                src={t.avatarUrl}
                alt={`Portrait of ${t.name}`}
                fill
                sizes="(min-width: 768px) 440px, 90vw"
                className={`animate-fade-in object-cover object-[50%_20%] ${muted}`}
              />
            )}
          </div>

          <div className="min-w-0">
            {t ? (
              <div className="animate-fade-in">
                <p className="m-0 font-serif text-[clamp(2.4rem,5vw,4.5rem)] font-medium italic leading-[0.98] tracking-[-0.025em] text-zinc-950 dark:text-stone-100">
                  {t.name}
                </p>
                <p className="mt-3 mb-0 flex flex-wrap items-center gap-x-3.5 gap-y-1 font-sans text-[13.5px] text-slate-500 dark:text-stone-400">
                  <span>{lifeYears(t.birthYear, t.deathYear, t.circa)}</span>
                  {t.eraTitle && <span className="font-cinzel text-[10.5px] uppercase tracking-[0.16em]">{t.eraTitle}</span>}
                  {t.coreBranch && <span className={smallCaps}>{t.coreBranch}</span>}
                </p>
                <blockquote className="mx-0 mt-[clamp(1.25rem,2.4vw,1.75rem)] mb-0 max-w-[30ch] font-serif text-[clamp(1.4rem,2.2vw,1.9rem)] italic leading-[1.3] text-zinc-950 dark:text-stone-100">
                  &ldquo;{t.hookQuote}&rdquo;
                </blockquote>
                {t.shortSummary && (
                  <p className="mt-[18px] mb-0 max-w-[60ch] font-serif text-[17px] leading-[1.65] text-zinc-700 dark:text-stone-300">
                    {t.shortSummary}
                  </p>
                )}
                <ThreadMap t={t} />
                <div className="mt-[26px] flex flex-wrap gap-3">
                  <Link href={`/philosophers/${t.slug}`} className={solidButton}>
                    Read about {call}
                  </Link>
                  {links > 0 && (
                    <Link href={`/network?thinker=${encodeURIComponent(t.slug)}`} className={ghostButton}>
                      See all {links} connections
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div aria-hidden="true" className="min-h-[26rem]" />
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
