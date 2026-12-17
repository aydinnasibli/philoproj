"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { muted, smallCaps, textLink } from "./parts";

export type HomeSchool = {
  slug: string;
  title: string;
  eraRange: string;
  tagline: string;
  startYear: number;
  coreIdeas: string[];
  /** The schools this one led to. */
  ledTo: string[];
  members: { slug: string; name: string; avatarUrl: string }[];
};

const ROW = 84;
const STAGGER = 46;
const TOP = 30;
const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** Rough width of a title in the tree's italic serif, to tell when a row is too full for one line. */
const labelWidth = (t: string) => t.length * 7.4 + 28;

/* The schools as a family tree by generations: no time scale; a school sits one row below the latest school
 * it grew out of, so lines of descent read straight down. Wide screens draw the tree, with the chosen
 * school's ancestors and descendants lit and its ideas beside it; narrower ones list each generation. */
function useTree(schools: HomeSchool[]) {
  return useMemo(() => {
    const by = new Map(schools.map((s) => [s.slug, s]));
    const children = new Map(schools.map((s) => [s.slug, s.ledTo.filter((c) => by.has(c) && c !== s.slug)]));
    const parents = new Map(schools.map((s) => [s.slug, [] as string[]]));
    for (const [p, cs] of children) for (const c of cs) parents.get(c)!.push(p);

    const depth = new Map<string, number>();
    const visiting = new Set<string>();
    const gen = (id: string): number => {
      if (depth.has(id)) return depth.get(id)!;
      if (visiting.has(id)) return 0;
      visiting.add(id);
      const ps = parents.get(id)!;
      const d = ps.length ? 1 + Math.max(...ps.map(gen)) : 0;
      visiting.delete(id);
      depth.set(id, d);
      return d;
    };
    const rows: string[][] = [];
    for (const s of [...schools].sort((a, b) => a.startYear - b.startYear)) (rows[gen(s.slug)] ??= []).push(s.slug);
    for (let i = 0; i < rows.length; i++) rows[i] ??= [];

    // Order each row under its parents (a few passes of the barycentre rule), so curves cross less.
    const at = new Map<string, number>();
    const place = () => rows.forEach((r) => r.forEach((id, i) => at.set(id, (i + 0.5) / r.length)));
    place();
    for (let pass = 0; pass < 4; pass++) {
      for (const r of rows.slice(1)) {
        const key = (id: string) => {
          const ps = parents.get(id)!;
          return ps.length ? ps.reduce((t, p) => t + at.get(p)!, 0) / ps.length : at.get(id)!;
        };
        r.sort((a, b) => key(a) - key(b));
      }
      place();
    }

    const lineage = (id: string) => {
      const walk = (from: string, next: (n: string) => string[], out = new Set<string>()) => {
        for (const n of next(from)) {
          if (out.has(n)) continue;
          out.add(n);
          walk(n, next, out);
        }
        return out;
      };
      return { up: walk(id, (n) => parents.get(n) ?? []), down: walk(id, (n) => children.get(n) ?? []) };
    };
    // Open on the school with the longest line through it.
    let start = schools[0]?.slug ?? "";
    let most = -1;
    for (const id of by.keys()) {
      const { up, down } = lineage(id);
      if (up.size + down.size > most) {
        most = up.size + down.size;
        start = id;
      }
    }
    const genOf = new Map(rows.flatMap((r, k) => r.map((id) => [id, k] as const)));
    return { by, children, parents, rows, genOf, lineage, start };
  }, [schools]);
}

export default function SchoolIndex({ schools }: { schools: HomeSchool[] }) {
  const { by, children, parents, rows, genOf, lineage, start } = useTree(schools);
  const [sel, setSel] = useState(start);
  const [peek, setPeek] = useState<string | null>(null);
  const [width, setWidth] = useState(900);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The curves draw in, generation by generation, the first time the tree comes into view. They are hidden
  // first only while the tree is still below the screen, so they can never be left undrawn.
  useEffect(() => {
    const el = box.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    let alive = true;
    let kill: (() => void) | null = null;
    let io: IntersectionObserver | null = null;
    void import("gsap").then(({ gsap }) => {
      if (!alive) return;
      const edges = el.querySelectorAll<SVGPathElement>("[data-edge]");
      gsap.set(edges, { strokeDashoffset: 1 });
      io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          io?.disconnect();
          gsap.to(edges, {
            strokeDashoffset: 0,
            duration: 0.7,
            ease: "power2.out",
            stagger: (_i: number, t: Element) => Number((t as SVGElement).dataset.gen) * 0.12,
          });
        },
        { rootMargin: "0px 0px -25% 0px" },
      );
      io.observe(el);
      kill = () => gsap.killTweensOf(edges);
    });
    return () => {
      alive = false;
      io?.disconnect();
      kill?.();
    };
  }, []);

  const pos = new Map<string, { x: number; y: number }>();
  const tops: number[] = [];
  let y = TOP;
  for (const r of rows) {
    const tight = r.reduce((t, id) => t + labelWidth(by.get(id)!.title), 0) > width * 0.92;
    tops.push(y);
    r.forEach((id, i) => pos.set(id, { x: 4 + (92 * (i + 0.5)) / r.length, y: y + (tight && i % 2 ? STAGGER : 0) }));
    y += tight ? ROW + STAGGER : ROW;
  }
  const height = y - ROW + 44;

  const active = peek ?? sel;
  const { up, down } = lineage(active);
  const lit = (id: string) => id === active || up.has(id) || down.has(id);
  const inUp = (n: string) => n === active || up.has(n);
  const inDown = (n: string) => n === active || down.has(n);
  const titles = (ids: string[]) => ids.map((p) => by.get(p)!.title);

  return (
    <>
      {/* Wide screens: the tree, and the chosen school beside it (below it until there is room). */}
      <div className="hidden gap-x-[clamp(32px,3vw,56px)] gap-y-8 lg:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div ref={box} className="relative" style={{ height }} onMouseLeave={() => setPeek(null)}>
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible text-zinc-950 dark:text-stone-100"
            viewBox={`0 0 ${width} ${height}`}
          >
            {[...children].flatMap(([a, cs]) =>
              cs.map((b) => {
                const p = pos.get(a)!;
                const q = pos.get(b)!;
                const px = (p.x / 100) * width;
                const qx = (q.x / 100) * width;
                const my = (p.y + 22 + q.y - 24) / 2;
                const on = (inUp(a) && inUp(b)) || (inDown(a) && inDown(b));
                return (
                  <path
                    key={`${a}>${b}`}
                    data-edge
                    data-gen={genOf.get(a)}
                    d={`M${px},${p.y + 22} C${px},${my} ${qx},${my} ${qx},${q.y - 24}`}
                    pathLength={1}
                    strokeDasharray="1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={on ? 1.6 : 1.1}
                    strokeOpacity={on ? 0.8 : 0.14}
                    className="transition-[stroke-opacity] duration-200"
                  />
                );
              }),
            )}
          </svg>
          {tops.map((t, k) => (
            <span key={k} aria-hidden="true" className="absolute left-0 font-sans text-[11px] text-zinc-400 dark:text-stone-500" style={{ top: t - 8 }}>
              {k + 1}
            </span>
          ))}
          {schools.map((s) => {
            const p = pos.get(s.slug)!;
            const from = titles(parents.get(s.slug)!);
            return (
              <button
                key={s.slug}
                type="button"
                aria-pressed={sel === s.slug}
                aria-label={`${s.title}, ${s.eraRange}${from.length ? `, grew out of ${from.join(", ")}` : ""}`}
                onClick={() => setSel(s.slug)}
                onMouseEnter={() => setPeek(s.slug)}
                onFocus={() => setPeek(s.slug)}
                onBlur={() => setPeek(null)}
                className={`absolute -translate-x-1/2 cursor-pointer whitespace-nowrap rounded-[2px] border-0 bg-transparent px-2 py-1 text-center [text-shadow:0_0_4px_#f5f5f4,0_0_8px_#f5f5f4,0_0_2px_#f5f5f4] dark:[text-shadow:0_0_4px_#1c1917,0_0_8px_#1c1917,0_0_2px_#1c1917] transition-opacity duration-200 focus-visible:outline-2 focus-visible:outline-zinc-600 ${lit(s.slug) ? "opacity-100" : "opacity-25"}`}
                style={{ left: `${p.x}%`, top: p.y - 22 }}
              >
                <b className={`block font-serif text-[1.05rem] italic leading-tight text-zinc-950 dark:text-stone-100 ${s.slug === active ? "font-semibold" : "font-medium"}`}>
                  {s.title}
                </b>
                <span className="block font-sans text-[11px] text-slate-500 dark:text-stone-400">{s.eraRange}</span>
              </button>
            );
          })}
        </div>
        <Detail school={by.get(sel)!} from={parents.get(sel)!} to={children.get(sel)!} by={by} onPick={setSel} />
      </div>

      {/* Phones and tablets: one line per generation, each school a link. */}
      <ol className="m-0 list-none p-0 lg:hidden">
        {rows.map((r, k) => (
          <li key={k} className="grid grid-cols-[28px_minmax(0,1fr)] border-b border-zinc-950/8 py-2 dark:border-stone-100/10">
            <span aria-hidden="true" className="pt-3 font-sans text-[11px] text-zinc-400 dark:text-stone-500">
              {k + 1}
            </span>
            <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0">
              {r.map((id) => {
                const from = titles(parents.get(id)!);
                return (
                  <li key={id}>
                    <Link
                      href={`/schools/${id}`}
                      className="inline-flex min-h-11 items-center font-serif text-[1.08rem] italic text-zinc-950 no-underline dark:text-stone-100"
                    >
                      {by.get(id)!.title}
                      {from.length > 0 && <span className="sr-only">, grew out of {from.join(", ")}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      <p className="mt-3 mb-0 font-sans text-[12px] text-slate-500 dark:text-stone-400 lg:hidden">
        Each line is one generation: a school sits one line below the latest school it grew out of.
      </p>
    </>
  );
}

function Detail({
  school: s,
  from,
  to,
  by,
  onPick,
}: {
  school: HomeSchool;
  from: string[];
  to: string[];
  by: Map<string, HomeSchool>;
  onPick: (slug: string) => void;
}) {
  const rel = (ids: string[]) =>
    ids.length ? (
      ids.map((id) => (
        <button
          key={id}
          type="button"
          onClick={() => onPick(id)}
          className="mr-3 inline-flex min-h-9 cursor-pointer items-center border-0 border-b border-zinc-950/20 bg-transparent p-0 font-serif text-base italic text-zinc-950 dark:border-stone-100/25 dark:text-stone-100"
        >
          {by.get(id)!.title}
        </button>
      ))
    ) : (
      <span className="font-sans text-sm text-slate-500 dark:text-stone-400">none in the library yet</span>
    );
  return (
    <aside
      aria-live="polite"
      className="rounded-[2px] border border-zinc-950/10 bg-stone-50/70 p-6 dark:border-stone-100/12 dark:bg-stone-900/60 xl:sticky xl:top-6"
    >
      <h3 className="m-0 text-[1.75rem] italic">{s.title}</h3>
      <p className="mt-1.5 mb-0 font-sans text-[13px] text-slate-500 dark:text-stone-400">
        {s.eraRange} · {plural(s.members.length, "thinker")}
      </p>
      {s.tagline && <p className="mt-3 mb-0 font-serif text-lg italic text-zinc-700 dark:text-stone-300">{s.tagline}</p>}
      {s.coreIdeas.length > 0 && (
        <ul className="mt-3 mb-0 pl-[18px] font-sans text-[14.5px] leading-normal text-zinc-700 dark:text-stone-300">
          {s.coreIdeas.map((i) => (
            <li key={i} className="mt-1">
              {i}
            </li>
          ))}
        </ul>
      )}
      {s.members.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {s.members.slice(0, 10).map((m) => (
            <Link
              key={m.slug}
              href={`/philosophers/${m.slug}`}
              title={m.name}
              className="relative block h-11 w-9 overflow-hidden rounded-[2px] bg-zinc-800 no-underline"
            >
              {m.avatarUrl ? (
                <Image src={m.avatarUrl} alt={m.name} fill sizes="36px" className={`object-cover object-[50%_20%] ${muted}`} />
              ) : (
                <span className="grid size-full place-items-center bg-[#f1efea] font-serif text-base italic text-zinc-700 dark:bg-stone-800 dark:text-stone-300">
                  <span aria-hidden="true">{initial(m.name)}</span>
                  <span className="sr-only">{m.name}</span>
                </span>
              )}
            </Link>
          ))}
        </div>
      )}
      <p className={`mt-5 mb-1 ${smallCaps}`}>Grew out of</p>
      <div>{rel(from)}</div>
      <p className={`mt-3 mb-1 ${smallCaps}`}>Led to</p>
      <div>{rel(to)}</div>
      <p className="mt-4 mb-0">
        <Link href={`/schools/${s.slug}`} className={textLink}>
          Read about {s.title.replace(/^The /, "the ")}
        </Link>
      </p>
    </aside>
  );
}
