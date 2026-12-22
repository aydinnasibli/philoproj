"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import Thumb from "@/components/layout/Thumb";
import { readRecent } from "@/lib/recent";
import type { ThreadThinker } from "@/lib/thread";
import { lifeYears, muted, solidButton } from "./parts";

const PLACES = [
  ["/network", "Network"],
  ["/lineage", "Lineage"],
  ["/schools", "Schools"],
  ["/philosophers", "Thinkers"],
  ["/library", "Library"],
  ["/paths", "Paths"],
  ["/dialogue", "Dialogue"],
] as const;

const SMALL_PRINT = [
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/privacy", "Privacy"],
  ["/terms", "Terms"],
] as const;

const PAST = 4;
const ring =
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";

const anyOf = (list: number[]) => list[Math.floor(Math.random() * list.length)];
const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

/** Fills its box, so one tile can change size with the viewport. */
function Medal({ t, px, className }: { t: ThreadThinker; px: number; className: string }) {
  return (
    <span
      data-medal
      className={`relative grid aspect-square place-items-center overflow-hidden rounded-full bg-[#e7e5e4] font-serif text-3xl italic text-zinc-700 dark:bg-stone-800 dark:text-stone-300 ${className}`}
    >
      {t.avatarUrl ? (
        <Thumb src={t.avatarUrl} alt="" px={px} className={`object-cover object-[50%_20%] ${muted}`} />
      ) : (
        <span aria-hidden="true">{initial(t.name)}</span>
      )}
    </span>
  );
}

type Lines = { past: string; next: string[] };

/* The end of the home page: a thread of thinkers, each shaped by the one before, that the reader carries on. */
export default function WhereNext({ thinkers, opening }: { thinkers: ThreadThinker[]; opening: number[] }) {
  const [line, setLine] = useState(opening);
  const [hot, setHot] = useState<number | null>(null);
  const [lines, setLines] = useState<Lines>({ past: "", next: [] });
  const loom = useRef<HTMLDivElement>(null);
  const nowName = useRef<HTMLParagraphElement>(null);

  const now = thinkers[line.at(-1) ?? -1];
  const first = thinkers[line[0]];

  useLayoutEffect(() => {
    const el = loom.current;
    if (!el) return;
    const draw = () => {
      const o = el.getBoundingClientRect();
      const box = (n: Element) => {
        const r = n.getBoundingClientRect();
        return { l: r.left - o.left, r: r.right - o.left, t: r.top - o.top, b: r.bottom - o.top, x: (r.left + r.right) / 2 - o.left, y: (r.top + r.bottom) / 2 - o.top };
      };
      const frame = el.querySelector("[data-frame]");
      const centre = el.querySelector("[data-now]");
      if (!frame || !centre) return;
      const f = box(frame);
      const below = box(centre).b;
      // Which way the thread runs is the grid's decision, so read it from the grid.
      const stacked = getComputedStyle(el).gridTemplateColumns.split(" ").length === 1;
      const past = [...el.querySelectorAll("[data-past] [data-medal]")].filter((n) => n.getClientRects().length).map(box);
      const a = past[0];
      const z = past.at(-1);
      let into = "";
      if (a && z) {
        // Stacked, the line turns down only once it is clear of the last name.
        const x = Math.max(f.x, z.x + 78);
        into = stacked
          ? `M${a.x},${a.y} H${x - 20} q20,0 20,20 V${f.t}`
          : `M${a.x},${a.y} H${z.x} C${z.r + 50},${z.y} ${f.l - 60},${f.y} ${f.l},${f.y}`;
      }
      setLines({
        past: into,
        next: [...el.querySelectorAll("[data-next] [data-medal]")].map(box).map((c) => {
          const mx = (f.r + c.l) / 2;
          return stacked
            ? `M${f.x},${below + 6} C${f.x},${below + 26} ${c.x},${c.t - 28} ${c.x},${c.t - 9}`
            : `M${f.r},${f.y} C${mx},${f.y} ${mx},${c.y} ${c.l - 9},${c.y}`;
        }),
      });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [line]);

  if (!now || !first) return null;

  const past = line.slice(0, -1);
  const shown = past.slice(-PAST);
  const years = now.birthYear - first.birthYear;

  const go = (next: number[]) => {
    setHot(null);
    setLine(next);
    // The button just pressed is gone from the page: keep keyboard and screen-reader users at the thread.
    nowName.current?.focus({ preventScroll: true });
  };

  const elsewhere = () => {
    const seen = new Set(readRecent().flatMap((v) => (v.kind === "thinker" ? [v.slug] : [])));
    const starts = thinkers.flatMap((t, i) => (t.avatarUrl && t.next.length > 1 && i !== line[0] ? [i] : []));
    const fresh = starts.filter((i) => !seen.has(thinkers[i].slug));
    const from = fresh.length ? fresh : starts;
    if (from.length) go([anyOf(from)]);
  };

  return (
    <section aria-labelledby="next-title" className="overflow-x-clip border-t border-zinc-950/10 pt-[clamp(3.5rem,6vw,6rem)] dark:border-stone-100/12">
      <div className="page-container">
        <header className="grid items-end gap-x-[clamp(2rem,5vw,6rem)] gap-y-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <h2
            id="next-title"
            className="m-0 max-w-[13em] text-balance font-serif text-[clamp(2.3rem,4.6vw,4.75rem)] font-medium italic leading-[0.98] tracking-[-0.022em] text-zinc-950 dark:text-stone-100"
          >
            Follow a thread you didn&rsquo;t plan to follow
          </h2>
          <p className="m-0 max-w-[40ch] font-serif text-[clamp(18px,1.4vw,22px)] leading-[1.5] text-pretty text-zinc-700 dark:text-stone-300">
            Every thinker passes something on. Choose who picks it up and see how far one thought can travel.
          </p>
        </header>

        <div
          ref={loom}
          className="relative mt-[clamp(1.75rem,3vw,3.25rem)] grid items-center gap-y-9 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-x-[clamp(3rem,6vw,7.5rem)]"
        >
          <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible fill-none stroke-zinc-900 dark:stroke-stone-200" strokeWidth={1.7}>
            <path d={lines.past} />
            {lines.next.map((d, i) => (
              <path key={i} d={d} strokeDasharray="5 6" className={`transition-opacity duration-200 ${hot === i ? "" : "opacity-50"}`} />
            ))}
          </svg>

          <ol
            data-past
            aria-label="The thread so far"
            className="relative m-0 flex min-h-[92px] list-none gap-[clamp(12px,1.5vw,26px)] p-0 empty:hidden lg:justify-end lg:empty:flex"
          >
            {shown.map((i, k) => {
              const t = thinkers[i];
              // Four fit beside the portrait only on wide screens and across a tablet.
              const spare = shown.length === PAST && k === 0 ? "hidden sm:block lg:hidden xl:block" : "";
              return (
                <li key={t.slug} className={`w-[clamp(58px,6vw,96px)] flex-none ${spare}`}>
                  <button
                    type="button"
                    onClick={() => go(line.slice(0, line.indexOf(i) + 1))}
                    aria-label={`Go back to ${t.name}`}
                    className={`group block w-full cursor-pointer rounded-[2px] border-0 bg-transparent p-0 text-center ${ring}`}
                  >
                    <Medal t={t} px={96} className="w-full shadow-[0_0_0_5px_var(--color-stone-50)] dark:shadow-[0_0_0_5px_var(--color-stone-900)]" />
                    <span className="-mx-1.5 mt-2.5 block font-serif text-base italic leading-[1.1] text-zinc-950 underline-offset-[3px] group-hover:underline dark:text-stone-100">
                      {t.name}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          <div data-now className="relative text-center">
            <div
              data-frame
              className="mx-auto aspect-[4/5] h-[290px] rounded-[2px] border border-zinc-950/10 bg-stone-50 p-2 shadow-[0_26px_40px_-22px_rgba(9,9,11,0.45)] lg:h-[clamp(300px,42svh,480px)] dark:border-stone-100/12 dark:bg-stone-900"
            >
              <div className="relative grid size-full place-items-center overflow-hidden bg-[#e7e5e4] dark:bg-stone-800">
                {now.avatarUrl ? (
                  <Image
                    key={now.slug}
                    src={now.avatarUrl}
                    alt={`Portrait of ${now.name}`}
                    fill
                    sizes="384px"
                    className={`animate-fade-in object-cover object-[50%_20%] ${muted}`}
                  />
                ) : (
                  <span aria-hidden="true" className="font-serif text-8xl italic text-zinc-700 dark:text-stone-300">
                    {initial(now.name)}
                  </span>
                )}
              </div>
            </div>
            <p
              ref={nowName}
              tabIndex={-1}
              className="mx-auto mt-5 mb-0 max-w-[14ch] font-serif text-[clamp(1.75rem,2.5vw,2.6rem)] font-medium italic leading-[1.05] text-zinc-950 outline-none dark:text-stone-100"
            >
              {now.name}
            </p>
            <p className="mt-1.5 mb-0 font-sans text-[13.5px] text-slate-500 dark:text-stone-400">{lifeYears(now.birthYear, now.deathYear, now.circa)}</p>
          </div>

          {now.next.length > 0 ? (
            <ul
              key={now.slug}
              data-next
              aria-label={`Who comes after ${now.name}`}
              className="relative m-0 grid animate-fade-in list-none grid-cols-3 gap-3 p-0 lg:grid-cols-1 lg:gap-[clamp(16px,2.6svh,30px)]"
            >
              {now.next.map(({ to, taught }, i) => {
                const t = thinkers[to];
                return (
                  <li key={t.slug}>
                    <button
                      type="button"
                      onClick={() => go([...line, to])}
                      onPointerEnter={() => setHot(i)}
                      onPointerLeave={() => setHot(null)}
                      onFocus={() => setHot(i)}
                      onBlur={() => setHot(null)}
                      className={`group grid w-full cursor-pointer content-start justify-items-center gap-3 rounded-[2px] border-0 bg-transparent p-0 text-center lg:grid-cols-[clamp(74px,7vw,112px)_minmax(0,1fr)] lg:items-center lg:justify-items-start lg:gap-[18px] lg:text-left ${ring}`}
                    >
                      <Medal
                        t={t}
                        px={112}
                        className="w-[84px] shadow-[0_0_0_5px_var(--color-stone-50),0_0_0_6px_rgba(9,9,11,0.16)] transition-shadow duration-200 group-hover:shadow-[0_0_0_4px_var(--color-stone-50),0_0_0_6px_var(--color-zinc-900)] lg:w-full dark:shadow-[0_0_0_5px_var(--color-stone-900),0_0_0_6px_rgba(250,250,249,0.2)] dark:group-hover:shadow-[0_0_0_4px_var(--color-stone-900),0_0_0_6px_var(--color-stone-200)]"
                      />
                      <span className="min-w-0">
                        <span className="block font-serif text-[clamp(1.25rem,1.7vw,1.75rem)] font-medium italic leading-[1.08] text-zinc-950 dark:text-stone-100">
                          {t.name}
                        </span>
                        <span className="mt-1 block font-sans text-[13px] leading-[1.4] text-slate-500 dark:text-stone-400">
                          {taught ? "taught by" : "influenced by"} {now.name}
                          <span className="hidden sm:block">{lifeYears(t.birthYear, t.deathYear, t.circa)}</span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="m-0 text-center font-serif text-[clamp(1.35rem,2vw,1.9rem)] italic leading-[1.25] text-zinc-700 lg:text-left dark:text-stone-300">
              The thread ends here, for now.
            </p>
          )}
        </div>

        <div className="mt-[clamp(1.75rem,3vw,2.75rem)] flex flex-wrap items-center justify-between gap-x-10 gap-y-3">
          <p className="m-0 font-serif text-[clamp(19px,1.5vw,24px)] italic leading-[1.35] text-zinc-950 dark:text-stone-100">
            {line.length === 1
              ? `Starting with ${now.name}.`
              : `${line.length} thinkers, ${years.toLocaleString("en")} ${years === 1 ? "year" : "years"} since ${first.name}.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={`/philosophers/${now.slug}`} className={solidButton}>
              Meet {now.name}
            </Link>
            <button
              type="button"
              onClick={elsewhere}
              className={`inline-flex min-h-[46px] cursor-pointer items-center rounded-[2px] border-0 bg-transparent p-0 font-sans text-[15px] font-medium text-zinc-900 underline decoration-zinc-950/30 underline-offset-[6px] hover:decoration-current dark:text-stone-200 dark:decoration-stone-100/30 ${ring}`}
            >
              Start somewhere else
            </button>
          </div>
        </div>
      </div>

      <div className="mt-[clamp(2.5rem,4vw,4rem)] border-t border-zinc-950/10 dark:border-stone-100/12">
        <div className="page-container flex flex-wrap justify-between gap-x-10 py-4">
          <nav aria-label="Explore" className="flex flex-wrap gap-x-6">
            {PLACES.map(([href, label]) => (
              <Link key={href} href={href} className={`inline-flex min-h-11 items-center rounded-[2px] font-serif text-[19px] italic text-zinc-950 underline-offset-[5px] hover:underline dark:text-stone-100 ${ring}`}>
                {label}
              </Link>
            ))}
          </nav>
          <nav aria-label="About this site" className="flex flex-wrap gap-x-6">
            {SMALL_PRINT.map(([href, label]) => (
              <Link key={href} href={href} className={`inline-flex min-h-11 items-center rounded-[2px] font-sans text-[13.5px] text-zinc-500 underline-offset-[5px] hover:underline dark:text-stone-400 ${ring}`}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
