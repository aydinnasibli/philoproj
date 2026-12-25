"use client";

import Link from "@/components/layout/IntentLink";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { lastName } from "@/lib/thinker-names";
import { eyebrow, textLink } from "./parts";
import "./strata.css";
import Thumb from "@/components/layout/Thumb";

export type StrataThinker = { slug: string; name: string; avatarUrl: string };
export type EraStrataItem = {
  slug: string;
  title: string;
  tradition: string;
  start: number;
  end: number;
  description: string;
  thinkers: StrataThinker[];
};

// World units are CSS px before the camera's scale. The camera looks down at TILT and turns the pile by TURN.
const SW = 640;
const SD = 400;
const TILT = 54;
const TURN = -22;
// Scroll per era, in svh.
const STEP = 12;
const DROP = 420;
const SIN = Math.sin((TILT * Math.PI) / 180);

const TRADITION: Record<string, string> = {
  Western: "Greece & Europe",
  Indian: "India",
  Chinese: "China",
  Japanese: "Japan",
  Korean: "Korea",
  Islamic: "Islamic world",
  African: "Africa",
  "Latin American": "Latin America",
};
const CLOTH = [
  ["#f4f1ea", "#27272a"],
  ["#e6e1d6", "#27272a"],
  ["#d8d1c3", "#1c1917"],
  ["#3f3f46", "#f5f5f4"],
  ["#ece8df", "#27272a"],
  ["#27272a", "#f5f5f4"],
] as const;

const dates = (a: number, b: number) => {
  if (b < 0) return `${-a} – ${-b} BC`;
  if (a < 0) return `${-a} BC – AD ${b}`;
  return a < 1000 ? `AD ${a} – ${b}` : `${a} – ${b}`;
};
const initial = (name: string) => name.replace(/^(The|Saint)\s+/, "").charAt(0).toUpperCase();
const spineTitle = (title: string) => title.replace(/^The\s+/, "").replace(/\s+Philosophy$/, "");
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3));
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** The largest square tile that fits all n thinkers on a cover. */
function tileSize(n: number) {
  const w = SW - 52;
  const h = SD - 56;
  let s = 104;
  while (s > 16) {
    if (Math.floor((w + 4) / (s + 4)) * Math.floor((h + 4) / (s + 4)) >= n) break;
    s -= 2;
  }
  return s;
}

const reducedMotion = {
  subscribe(cb: () => void) {
    const m = matchMedia("(prefers-reduced-motion: reduce)");
    m.addEventListener("change", cb);
    return () => m.removeEventListener("change", cb);
  },
  get: () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  server: () => false,
};

/* "Twenty-six centuries, in layers". Every era is a bound volume as thick as it lasted, laid on the pile in
 * the order it began, with its thinkers printed on its cover and its name on its spine. Scrolling through the
 * section lays the volumes down one by one; the caption beside the pile is the era on top. With reduced
 * motion the pile starts complete, and the buttons take volumes off it and put them back without moving. The pile is a picture: the caption,
 * its buttons and the list for screen readers carry everything it shows. */
/** The volumes, oldest at the bottom: each as thick as its era lasted (square-rooted, so the long ones don't
 *  dwarf the rest), and z is where its bottom sits on the pile. */
function pile(eras: EraStrataItem[]) {
  let z = 0;
  return [...eras]
    .sort((a, b) => a.start - b.start)
    .map((e, i) => {
      const t = Math.round(20 + Math.sqrt(Math.max(0, e.end - e.start)) * 1.05);
      const v = { e, i, z, t, cloth: CLOTH[(i * 5) % CLOTH.length], tile: tileSize(e.thinkers.length) };
      z += t;
      return v;
    });
}

export default function EraStrata({ eras }: { eras: EraStrataItem[] }) {
  const vols = pile(eras);
  const order = vols.map((v) => v.e);
  const n = order.length;

  const reduce = useSyncExternalStore(reducedMotion.subscribe, reducedMotion.get, reducedMotion.server);
  const [cur, setCur] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const jump = useRef<((i: number) => void) | null>(null);

  useEffect(() => {
    const sc = scene.current;
    const camEl = cam.current;
    const tr = track.current;
    if (!sc || !camEl || !tr) return;
    const vols = pile(eras);
    const n = vols.length;
    const books = [...camEl.querySelectorAll<HTMLElement>("[data-vol]")];
    const shades = books.map((b) => b.querySelector<HTMLElement>("[data-shade]"));
    let k = 1;
    let h = 800;
    let f = -1;
    let focus = -1;

    const apply = (next: number, force = false) => {
      next = Math.max(0, Math.min(n - 1, next));
      if (!force && Math.abs(next - f) < 0.0005) return;
      f = next;
      const fl = Math.floor(f);
      const top = (i: number) => vols[i].z + vols[i].t;
      const camZ = top(fl) + (fl < n - 1 ? (top(fl + 1) - top(fl)) * ease(f - fl) : 0);
      // Look at the middle of the pile, and step back as it grows so all of it stays in frame.
      const scale = k * Math.min(1, (h * 0.92) / (camZ * SIN * k + SD * 1.25 * k + 130));
      camEl.style.transform = `scale(${scale}) rotateX(${TILT}deg) rotateZ(${TURN}deg) translateZ(${-camZ * 0.5}px)`;
      books.forEach((b, i) => {
        // Volume i comes down while f goes from i-1 to i.
        const t = i === 0 ? 1 : clamp01((f - (i - 1)) * 1.15);
        b.style.visibility = t <= 0.001 ? "hidden" : "";
        b.style.opacity = String(Math.min(1, t * 2.2));
        b.style.transform = `translateZ(${vols[i].z + (1 - ease(t)) * DROP}px)`;
        // The cover under it darkens as the next volume comes down.
        const tn = i < n - 1 ? clamp01((f - i) * 1.15) : 0;
        const sh = shades[i];
        if (sh) sh.style.opacity = tn > 0 && tn < 1 ? String(0.1 * Math.sin(tn * Math.PI)) : "0";
      });
      const c = Math.max(0, Math.min(n - 1, Math.round(f + 0.05)));
      if (c !== focus) {
        focus = c;
        setCur(c);
      }
      if (f > 0.4 && hint.current) hint.current.style.opacity = "0";
    };

    const fit = () => {
      k = Math.min(1.3, sc.clientWidth / (SW * 1.25), sc.clientHeight / (SD * 1.9));
      h = sc.clientHeight;
      apply(f < 0 ? (reduce ? n - 1 : 0) : f, true);
    };
    const onScroll = () => apply(-tr.getBoundingClientRect().top / ((innerHeight * STEP) / 100));
    let raf = 0;
    const tick = () => {
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), onScroll()));
    };

    const ro = new ResizeObserver(fit);
    ro.observe(sc);
    fit();
    if (!reduce) {
      onScroll();
      addEventListener("scroll", tick, { passive: true });
    }
    jump.current = (i: number) => apply(i, true);
    return () => {
      ro.disconnect();
      removeEventListener("scroll", tick);
      cancelAnimationFrame(raf);
      jump.current = null;
    };
  }, [eras, reduce]);

  const go = (i: number) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (reduce || !track.current) {
      jump.current?.(i);
      return;
    }
    const top = track.current.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + (i * innerHeight * STEP) / 100 + 2, behavior: "smooth" });
  };

  const showTip = (el: HTMLElement | null) => {
    const t = tip.current;
    if (!t) return;
    if (!el?.dataset.name) {
      t.style.opacity = "0";
      return;
    }
    const r = el.getBoundingClientRect();
    t.textContent = el.dataset.name;
    t.style.left = `${r.left + r.width / 2}px`;
    t.style.top = `${r.top}px`;
    t.style.opacity = "1";
  };

  const e = order[Math.min(cur, n - 1)];
  if (!e) return null;
  const count = e.thinkers.length;

  return (
    <>
      <div ref={track} className="relative" style={reduce ? undefined : { height: `calc(100svh + ${(n - 1) * STEP}svh)` }}>
        <div className="sticky top-0 grid h-svh max-h-[1000px] min-h-[600px] grid-rows-[56%_44%] gap-0 pb-[76px] md:pb-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)] lg:grid-rows-1 lg:items-center lg:gap-[clamp(20px,3vw,56px)]">
          <div ref={scene} aria-hidden="true" className="vol-scene relative h-full">
            <div
              ref={cam}
              className="vol-cam"
              style={{ transform: `scale(0.9) rotateX(${TILT}deg) rotateZ(${TURN}deg)` }}
              onClick={(ev) => {
                const b = (ev.target as HTMLElement).closest<HTMLElement>("[data-vol]");
                if (b && !(ev.target as HTMLElement).closest("a")) go(Number(b.dataset.vol));
              }}
              onPointerOver={(ev) => showTip((ev.target as HTMLElement).closest<HTMLElement>("[data-name]"))}
              onPointerLeave={() => showTip(null)}
            >
              {vols.map((v) => (
                <div
                  key={v.e.slug}
                  data-vol={v.i}
                  className="vol"
                  style={{ left: -SW / 2, top: -SD / 2, width: SW, height: SD, transform: `translateZ(${v.z}px)`, visibility: v.i === 0 || reduce ? undefined : "hidden" }}
                >
                  <div
                    className="vol-spine"
                    style={{ top: SD, width: SW, height: v.t, transform: `translateZ(${v.t}px) rotateX(-90deg)`, background: v.cloth[0], color: v.cloth[1] }}
                  >
                    <b>{spineTitle(v.e.title)}</b>
                    <i>{dates(v.e.start, v.e.end)}</i>
                    <small>{TRADITION[v.e.tradition] ?? v.e.tradition}</small>
                  </div>
                  <div className="vol-edge" style={{ width: v.t, height: SD }} />
                  <div className="vol-cover" style={{ transform: `translateZ(${v.t}px)` }}>
                    <div className="vol-tiles" style={{ "--fz": `${Math.round(v.tile * 0.46)}px` } as CSSProperties}>
                      {v.e.thinkers.map((t) => (
                        <Link
                          key={t.slug}
                          href={`/philosophers/${t.slug}`}
                          tabIndex={-1}
                          data-name={t.name}
                          style={{ width: v.tile, height: v.tile }}
                        >
                          {t.avatarUrl ? (
                            <Thumb src={t.avatarUrl} alt="" px={v.tile} />
                          ) : v.tile >= 44 ? (
                            // No portrait: the name set like a medal's legend, which reads better than a lone initial.
                            <span className="vol-name font-cinzel" style={{ fontSize: Math.max(7, Math.min(13, (v.tile * 1.5) / Math.max(5, lastName(t).length))) }}>
                              {lastName(t)}
                            </span>
                          ) : (
                            initial(t.name)
                          )}
                        </Link>
                      ))}
                    </div>
                    <div data-shade className="vol-shade" />
                  </div>
                </div>
              ))}
            </div>
            {!reduce && (
              <p ref={hint} className="vol-hint absolute bottom-5 left-0 m-0 font-serif text-[15px] italic text-slate-500 dark:text-stone-400">
                Scroll to lay down the eras
              </p>
            )}
          </div>

          <div aria-live="polite" className="self-start overflow-y-auto py-1.5 lg:max-h-full lg:self-center lg:py-5">
            <div key={e.slug} className="vol-caption">
              <div className={eyebrow}>
                {TRADITION[e.tradition] ?? e.tradition} · {count} {count === 1 ? "thinker" : "thinkers"}
              </div>
              <h3 className="mt-2.5 mb-1 font-serif text-[34px] font-medium italic leading-none tracking-[-0.02em] text-zinc-950 lg:text-[clamp(36px,3.3vw,54px)] dark:text-stone-100">
                {e.title}
              </h3>
              <div className="font-serif text-lg italic text-slate-500 dark:text-stone-400">{dates(e.start, e.end)}</div>
              {e.description && (
                <p className="mt-4 mb-0 max-w-[44ch] font-serif text-[16.5px] leading-[1.55] text-zinc-800 lg:text-[clamp(17px,1.25vw,19.5px)] dark:text-stone-300">
                  {e.description}
                </p>
              )}
              {count > 0 && (
                <Link href={`/philosophers#era-${e.slug}`} className={`${textLink} mt-2.5`}>
                  {count === 1 ? "Its thinker" : `All ${count} of its thinkers`}
                </Link>
              )}
            </div>
            <div className="mt-4 flex items-center gap-1.5 border-t border-zinc-950/10 pt-3.5 dark:border-stone-100/12">
              <button type="button" className="vol-btn" disabled={cur === 0} onClick={() => go(cur - 1)}>
                ↓ Older
              </button>
              <button type="button" className="vol-btn" disabled={cur === n - 1} onClick={() => go(cur + 1)}>
                Newer ↑
              </button>
              <span className="ml-2 font-serif text-[15px] italic text-slate-500 dark:text-stone-400">
                Era {cur + 1} of {n}
              </span>
            </div>
          </div>
        </div>
      </div>
      <span ref={tip} aria-hidden="true" className="vol-tip" />
      <ol className="sr-only" aria-label="Eras, oldest first">
        {order.map((x) => (
          <li key={x.slug}>
            <Link href={`/philosophers#era-${x.slug}`}>
              {x.title}, {dates(x.start, x.end)}, {TRADITION[x.tradition] ?? x.tradition}: {x.thinkers.map((t) => t.name).join(", ")}
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}
