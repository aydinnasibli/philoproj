"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { lastName } from "@/lib/thinker-names";
import { eyebrow, ghostButton, smallCaps, solidButton } from "./parts";

/* The home page: one great face made of every philosopher's portrait. Each tile is a portrait, picked
 * for how light or dark it is and washed with the colour of that spot on the face. A lens under the
 * pointer swells the tiles so their faces can be seen. Every few seconds the tiles turn over and set
 * themselves into the next face. Until every tile has loaded the face is its plain portrait, which then
 * turns over into the mosaic. Drawn on one canvas. */

export type MosaicThinker = { slug: string; name: string; avatarUrl: string; hookQuote: string };

/** The faces the mosaic draws, with the head-and-shoulders part of each portrait
 *  (left, top and width as shares of the picture; the height is 1.25 × the width). */
const FACES: { slug: string; box: [number, number, number] }[] = [
  { slug: "kant", box: [0.12, 0.02, 0.72] },
  { slug: "confucius", box: [0.18, 0, 0.62] },
  { slug: "de-beauvoir", box: [0.12, 0.04, 0.8] },
  { slug: "nietzsche", box: [0.14, 0.04, 0.72] },
  { slug: "tagore", box: [0.08, 0.02, 0.86] },
  { slug: "socrates", box: [0.12, 0, 0.8] },
];

const TW = 40, TH = 50; // a tile in the atlas
const HOLD_MS = 9000; // how long each face stays
const SPREAD = "((min-width: 760px) and (min-aspect-ratio: 7/5))"; // keep in step with @custom-variant spread
const img = (url: string, w: number) => `/_next/image?url=${encodeURIComponent(url)}&w=${w}&q=75`;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Cell = { tile: number; col: string; delay: number };

function loadImage(src: string, priority: "high" | "low"): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const im = new Image();
    im.decoding = "async";
    im.fetchPriority = priority;
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

export default function MosaicHome({
  thinkers,
  stats,
}: {
  thinkers: MosaicThinker[];
  /** Counts for the title block, as the Thinkers index shows them. */
  stats: readonly (readonly [number, string])[];
}) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const footRef = useRef<HTMLDivElement>(null);
  const colRef = useRef<HTMLDivElement>(null);
  const pickRef = useRef<(i: number) => void>(() => {});
  const faces = FACES.flatMap((f) => {
    const t = thinkers.find((x) => x.slug === f.slug);
    return t ? [{ ...f, t }] : [];
  });
  const [fi, setFi] = useState(0);
  const face = faces[fi] ?? faces[0];
  const tiles = thinkers.filter((t) => t.avatarUrl);
  // In the HTML, so the first portrait is on its way before this script runs.
  if (faces[0]) preload(img(faces[0].t.avatarUrl, 640), { as: "image", fetchPriority: "high" });

  useEffect(() => {
    const canvas = canvasRef.current;
    const tip = tipRef.current;
    if (!canvas || !tip || !faces.length || !tiles.length) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true;

    // ── The atlas: every portrait as a small tile, with its average brightness ──
    const atlas = document.createElement("canvas");
    atlas.width = TW * 10;
    atlas.height = TH * Math.ceil(tiles.length / 10);
    const actx = atlas.getContext("2d", { willReadFrequently: true });
    const lum: number[] = tiles.map(() => 128);
    let order: number[] = [];
    let ready = false;

    let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, cell = 10, ox = 0, oy = 0;
    let cur: Cell[] | null = null, prev: Cell[] | null = null, t0 = 0, index = 0;
    let mx = -1e4, my = -1e4, lensK = 0, raf = 0, timer = 0;
    const targets = new Map<string, Promise<HTMLImageElement | null>>();

    const size = () => {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      // Same rule as the `spread` variant in globals.css, so text and face agree.
      const narrow = !window.matchMedia(SPREAD).matches;
      if (narrow) {
        // Fit the face in the room between the title and the name below it.
        const top = (headRef.current?.getBoundingClientRect().bottom ?? r.top + H * 0.2) - r.top + 16;
        const bottom = (footRef.current?.getBoundingClientRect().top ?? r.top + H * 0.82) - r.top - 16;
        const faceH = Math.max(H * 0.3, bottom - top);
        cell = Math.max(6, Math.round(faceH / 52));
        cols = Math.floor(Math.min(faceH * 0.78, W - 16) / cell);
        rows = Math.floor(faceH / (cell * 1.25));
        ox = (W - cols * cell) / 2;
        oy = top + (faceH - rows * cell * 1.25) / 2;
      } else {
        // Fit the face in the room right of the text column.
        const textRight = Math.max(
          headRef.current?.getBoundingClientRect().right ?? 0,
          footRef.current?.getBoundingClientRect().right ?? 0,
        ) - r.left + 24;
        const room = W - textRight - W * 0.04;
        const faceW = Math.min(H * 0.96 * 0.78, room);
        const faceH = faceW / 0.78;
        cell = Math.max(7, Math.round(faceH / 76));
        cols = Math.floor(faceW / cell);
        rows = Math.floor(faceH / (cell * 1.25));
        const gw = cols * cell;
        ox = Math.max(textRight, Math.min(W - gw - W * 0.04, W * 0.62 - gw / 2));
        oy = (H - rows * cell * 1.25) / 2;
      }
    };

    // ── The plain portrait, shown while the tiles load ──
    const target = (f: (typeof faces)[number]) => {
      const loading = targets.get(f.slug) ?? loadImage(img(f.t.avatarUrl, 640), "high");
      targets.set(f.slug, loading);
      return loading;
    };
    /** The head-and-shoulders part of a portrait, in its own pixels. */
    const crop = (im: HTMLImageElement, [bl, bt, bw]: [number, number, number]) => {
      const w = im.naturalWidth * bw;
      return { x: im.naturalWidth * bl, y: im.naturalHeight * bt, w, h: Math.min(w * 1.25, im.naturalHeight * (1 - bt)) };
    };
    let plain: { im: HTMLImageElement; part: ReturnType<typeof crop>; since: number } | null = null;
    const showPlain = async () => {
      const k = index;
      const im = await target(faces[k]);
      if (!alive || !im || cur || index !== k) return;
      size();
      plain = { im, part: crop(im, faces[k].box), since: performance.now() };
    };

    // ── A face becomes a grid of cells; each takes the portrait closest to its brightness ──
    const grid = async (k: number): Promise<Cell[] | null> => {
      const f = faces[k];
      const im = await target(f);
      if (!im || !cols || !rows) return null;
      const g = document.createElement("canvas");
      g.width = cols;
      g.height = rows;
      const gctx = g.getContext("2d", { willReadFrequently: true });
      if (!gctx) return null;
      const part = crop(im, f.box);
      gctx.drawImage(im, part.x, part.y, part.w, part.h, 0, 0, cols, rows);
      const d = gctx.getImageData(0, 0, cols, rows).data;
      const out: Cell[] = [];
      const cx = cols / 2, cy = rows * 0.4;
      for (let j = 0; j < cols * rows; j++) {
        const r = d[j * 4], gg = d[j * 4 + 1], b = d[j * 4 + 2];
        const L = 0.3 * r + 0.59 * gg + 0.11 * b;
        let lo = 0, hi = order.length - 1;
        while (lo < hi) {
          const m = (lo + hi) >> 1;
          if (lum[order[m]] < L) lo = m + 1; else hi = m;
        }
        const pickAt = clamp(lo + Math.floor(Math.random() * 7) - 3, 0, order.length - 1);
        const x = j % cols, y = Math.floor(j / cols);
        out.push({ tile: order[pickAt], col: `rgb(${r},${gg},${b})`, delay: Math.hypot(x - cx, (y - cy) * 1.1) * 22 + Math.random() * 160 });
      }
      return out;
    };

    const pick = async (k: number) => {
      index = (k + faces.length) % faces.length;
      setFi(index);
      window.clearTimeout(timer);
      if (!ready) return void showPlain();
      size();
      const g = await grid(index);
      if (!alive || !g) return;
      if (cur) plain = null;
      prev = cur;
      cur = g;
      t0 = performance.now();
      if (!reduce) timer = window.setTimeout(() => pick(index + 1), HOLD_MS);
    };
    pickRef.current = (k: number) => void pick(k);

    void showPlain();
    Promise.all(
      tiles.map(async (t, i) => {
        const im = await loadImage(img(t.avatarUrl, 96), "low");
        if (!im || !actx) return;
        const x = (i % 10) * TW, y = Math.floor(i / 10) * TH;
        // Cover the tile, keeping the top of the picture (where the face usually is).
        const s = Math.max(TW / im.naturalWidth, TH / im.naturalHeight);
        const w = TW / s, h = TH / s;
        actx.drawImage(im, (im.naturalWidth - w) / 2, (im.naturalHeight - h) * 0.15, w, h, x, y, TW, TH);
        const data = actx.getImageData(x, y, TW, TH).data;
        let sum = 0;
        for (let p = 0; p < data.length; p += 4) sum += 0.3 * data[p] + 0.59 * data[p + 1] + 0.11 * data[p + 2];
        lum[i] = sum / (data.length / 4);
      }),
    ).then(() => {
      if (!alive) return;
      order = tiles.map((_, i) => i).sort((a, b) => lum[a] - lum[b]);
      ready = true;
      void pick(index);
    });

    // ── Drawing ──
    const drawTile = (c: Cell, x: number, y: number, w: number, h: number) => {
      const i = c.tile;
      ctx.globalAlpha = 1;
      ctx.drawImage(atlas, (i % 10) * TW, Math.floor(i / 10) * TH, TW, TH, x, y, w, h);
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = c.col;
      ctx.fillRect(x, y, w, h);
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!cur && !plain) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const ch = cell * 1.25, el = now - t0;
      if (!cur) {
        if (!plain) return;
        const { x, y, w, h } = plain.part;
        ctx.globalAlpha = reduce ? 1 : clamp((now - plain.since) / 300, 0, 1);
        ctx.drawImage(plain.im, x, y, w, h, ox, oy, cols * cell - 1, rows * ch - 1);
        ctx.globalAlpha = 1;
        return;
      }
      const R = Math.max(110, cell * 9);
      lensK += ((mx > -1e3 ? 1 : 0) - lensK) * 0.12;
      const near: [number, number][] = [];
      for (let k = 0; k < cur.length; k++) {
        const x = ox + (k % cols) * cell, y = oy + Math.floor(k / cols) * ch;
        const d = Math.hypot(x + cell / 2 - mx, y + ch / 2 - my);
        if (lensK > 0.02 && d < R) { near.push([k, d]); continue; }
        // Turning over: the old tile folds away, the new one opens.
        const p = reduce || !(prev || plain) ? 1 : clamp((el - cur[k].delay) / 420, 0, 1);
        if (p < 0.5 && prev && prev[k]) {
          const s = 1 - p * 2;
          drawTile(prev[k], x, y + (ch * (1 - s)) / 2, cell - 1, ch * s - 1);
        } else if (p < 0.5 && plain) {
          const s = 1 - p * 2;
          const { part } = plain;
          const pw = part.w / cols, ph = part.h / rows;
          ctx.globalAlpha = 1;
          // Untouched cells keep the hairline between them covered, so the portrait stays whole until each one turns.
          ctx.drawImage(plain.im, part.x + (k % cols) * pw, part.y + Math.floor(k / cols) * ph, pw, ph, x, y + (ch * (1 - s)) / 2, p ? cell - 1 : cell, p ? Math.max(0, ch * s - 1) : ch);
        } else {
          const s = prev || plain ? (p - 0.5) * 2 : 1;
          drawTile(cur[k], x, y + (ch * (1 - s)) / 2, cell - 1, ch * s - 1);
        }
      }
      // The lens: tiles under the pointer swell, nearest on top.
      near.sort((a, b) => b[1] - a[1]);
      for (const [k, d] of near) {
        const x = ox + (k % cols) * cell + cell / 2, y = oy + Math.floor(k / cols) * ch + ch / 2;
        const q = 1 - d / R, m = 1 + lensK * 2.6 * q * q;
        const px = mx + (x - mx) * (1 + lensK * 0.9 * q), py = my + (y - my) * (1 + lensK * 0.9 * q);
        const w = (cell - 1) * m, h = (ch - 1) * m;
        drawTile(cur[k], px - w / 2, py - h / 2, w, h);
        if (q > 0.6) {
          ctx.globalAlpha = 0.5 * lensK;
          ctx.strokeStyle = document.documentElement.classList.contains("dark") ? "#0c0a09" : "#fafaf9";
          ctx.strokeRect(px - w / 2, py - h / 2, w, h);
        }
      }
      ctx.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);

    // ── Pointer: the lens, the name under it, and a click to meet them ──
    const tileAt = (x: number, y: number) => {
      const c = Math.floor((x - ox) / cell), r = Math.floor((y - oy) / (cell * 1.25));
      if (!cur || c < 0 || r < 0 || c >= cols || r >= rows) return -1;
      return cur[r * cols + c]?.tile ?? -1;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.buttons === 0) return;
      const b = canvas.getBoundingClientRect();
      mx = e.clientX - b.left;
      my = e.clientY - b.top;
      const i = tileAt(mx, my);
      if (i >= 0) {
        tip.textContent = tiles[i].name;
        tip.style.left = `${mx}px`;
        tip.style.top = `${my - (e.pointerType === "mouse" ? 20 : 70)}px`;
        tip.style.opacity = "1";
        canvas.style.cursor = "pointer";
      } else {
        tip.style.opacity = "0";
        canvas.style.cursor = "default";
      }
    };
    const onLeave = () => {
      mx = my = -1e4;
      tip.style.opacity = "0";
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onMove(e);
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") onLeave();
    };
    const onClick = (e: MouseEvent) => {
      const b = canvas.getBoundingClientRect();
      const i = tileAt(e.clientX - b.left, e.clientY - b.top);
      if (i >= 0 && (e as PointerEvent).pointerType !== "touch") router.push(`/philosophers/${tiles[i].slug}`);
    };
    const onResize = () => { if (ready) void pick(index); else size(); };
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("click", onClick);
    const ro = new ResizeObserver(onResize);
    ro.observe(canvas);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("click", onClick);
    };
    // The thinkers come from the server once; the engine is set up once per page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drop the extras one by one until the column fits the screen. Watches the section (whose size the text can't
  // change), so hiding things can't set it off again.
  useLayoutEffect(() => {
    const col = colRef.current;
    const sec = col?.parentElement;
    if (!col || !sec) return;
    const fit = () => {
      const steps = ["noquote", "nodesc", "nostats"];
      steps.forEach((k) => delete col.dataset[k]);
      for (const k of steps) {
        // The name block may use up to half the bottom margin before anything is dropped.
        const room = col.getBoundingClientRect().bottom - parseFloat(getComputedStyle(col).paddingBottom) / 2;
        if ((footRef.current?.getBoundingClientRect().bottom ?? 0) <= room + 1) break;
        col.dataset[k] = "";
      }
    };
    fit();
    void document.fonts?.ready.then(fit);
    const ro = new ResizeObserver(fit);
    ro.observe(sec);
    return () => ro.disconnect();
  }, [fi]);

  if (!face) return null;
  const call = lastName(face.t);

  return (
    <section aria-label="Made of each other" className="relative h-page overflow-hidden text-zinc-950 dark:text-stone-100">
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full touch-none" />

      {/* Title above, name below, in one column so they can never overlap; where they don't fit, the quote, then
          the description, then the counts give way. */}
      <div ref={colRef} className="group/col pointer-events-none absolute inset-y-0 left-[clamp(1.25rem,4vw,4rem)] right-[clamp(1.25rem,4vw,4rem)] flex flex-col justify-between gap-6 pt-[clamp(1.25rem,7vh,5rem)] pb-[clamp(1.25rem,7vh,4rem)] not-spread:[@media(max-height:700px)]:py-5 spread:right-auto spread:w-[min(34rem,40vw)]">
        <div ref={headRef}>
          {/* Short phones give up the brand line (the header has it), then the face buttons, to keep the portrait clear of the text. */}
          {/* The brand line sits inside the h1 so the page's main heading names the site, with no change to the look. */}
          <h1 className="m-0">
            <span className={`block ${eyebrow} not-spread:[@media(max-height:700px)]:sr-only`}>Nousophia</span>
            <span className="mt-[clamp(0.75rem,1.6vh,1.25rem)] not-spread:[@media(max-height:700px)]:mt-0 block font-serif italic font-medium text-[clamp(2.3rem,min(5vw,9.5vh),5.4rem)] leading-[0.94] tracking-[-0.03em]">
              Every face here is made of all the others
            </span>
          </h1>
          <p className="spread:hidden group-data-nodesc/col:hidden mt-3 mb-0 max-w-[60ch] text-balance font-serif text-[17px] leading-[1.45] text-zinc-700 dark:text-stone-300">
            A map of the world’s philosophy: who taught whom, and what they argued about.
          </p>
          <p className="not-spread:hidden group-data-nodesc/col:hidden mt-5 mb-0 max-w-[34ch] font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.5] text-zinc-700 dark:text-stone-300">
            A map of the world’s philosophy: who taught whom, and what they argued about. This is {call}, set with the
            portraits of {tiles.length} philosophers. Move over the face to look closer.
          </p>
          <dl className="not-spread:hidden group-data-nostats/col:hidden mt-[clamp(1.25rem,3vh,2rem)] mb-0 flex gap-[clamp(24px,2.6vw,44px)]">
            {stats.map(([n, label]) => (
              <div key={label} className="flex flex-col-reverse gap-1.5">
                <dt className={smallCaps}>{label}</dt>
                <dd className="m-0 font-serif italic text-[clamp(30px,2.6vw,44px)] leading-none">{n}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div ref={footRef} className="pointer-events-auto spread:max-w-[30rem]">
          <p className="m-0 font-serif italic font-medium text-[clamp(2rem,3.2vw,3.2rem)] leading-none" aria-live="polite">
            {face.t.name}
          </p>
          {face.t.hookQuote && (
            <p className="not-spread:hidden group-data-noquote/col:hidden mt-3 mb-0 max-w-[32ch] font-serif italic text-[clamp(1.05rem,1.25vw,1.25rem)] leading-[1.4] text-zinc-700 dark:text-stone-300">
              &ldquo;{face.t.hookQuote}&rdquo;
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/philosophers/${face.t.slug}`} className={solidButton}>
              Read about {call}
            </Link>
            <Link href="/network" className={`${ghostButton} not-spread:hidden`}>
              Walk the network
            </Link>
          </div>
          <div className="mt-5 flex gap-1.5 not-spread:[@media(max-height:600px)]:hidden" role="group" aria-label="Choose a face">
            {faces.map((f, i) => (
              <button
                key={f.slug}
                type="button"
                aria-label={f.t.name}
                aria-pressed={i === fi}
                onClick={() => pickRef.current(i)}
                className={`relative size-11 shrink-0 overflow-hidden rounded-full border-2 bg-zinc-900 p-0 cursor-pointer shadow-[0_0_0_1px_rgba(9,9,11,0.1)] transition-[opacity,border-color] duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300 ${i === fi ? "opacity-100 border-stone-50 dark:border-stone-900 ring-1 ring-zinc-950 dark:ring-stone-100" : "opacity-60 border-transparent hover:opacity-90"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(f.t.avatarUrl, 96)} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        ref={tipRef}
        aria-hidden="true"
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full bg-zinc-950/90 text-stone-50 dark:bg-stone-100/95 dark:text-zinc-950 px-3 py-1.5 font-serif italic text-[15px] opacity-0 transition-opacity duration-150"
      />
    </section>
  );
}
