"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/* The thinker page's hero: the Before and After rows are rendered on the server;
 * this draws the lines between them and the thinker, measured from the page, and lights one line while its
 * thinker is pointed at. The lines are hidden below 1101px, where the rows stack (CSS). */

type Wire = { d: string; kind: string; slug: string };
type Drawing = { wires: Wire[]; trunk: string | null; pin: { x: number; y: number } | null };

const EMPTY: Drawing = { wires: [], trunk: null, pin: null };

/** The straight run into each arrowhead: without it the line is still bending there and the head looks crooked. */
const RUN_IN = 14;
/** A vertical S-curve from (x1, y1) down to (x2, y2), straight at the end. */
const vcurve = (x1: number, y1: number, x2: number, y2: number, f = 0.55) => {
  const end = y2 - RUN_IN;
  const k = (end - y1) * f;
  return `M${x1} ${y1}C${x1} ${y1 + k} ${x2} ${end - k} ${x2} ${end}V${y2}`;
};
/** n end points spread evenly across a span, so lines don't bunch up. */
const spread = (a: number, b: number, n: number, i: number) => (n === 1 ? (a + b) / 2 : a + ((b - a) * i) / (n - 1));

export default function LineageTree({ labelledBy, children }: { labelledBy: string; children: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const [drawing, setDrawing] = useState<Drawing>(EMPTY);
  const [lit, setLit] = useState<string | null>(null);

  const layout = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!window.matchMedia("(min-width: 1101px)").matches) { setDrawing(EMPTY); return; }
    const S = root.getBoundingClientRect();
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { t: r.top - S.top, b: r.bottom - S.top, w: r.width, cx: (r.left + r.right) / 2 - S.left };
    };
    const portrait = root.querySelector(".tp-portrait");
    const acts = root.querySelector(".tp-acts");
    if (!portrait || !acts) return;
    const P = box(portrait);
    const A = box(acts);
    const wires: Wire[] = [];
    // Before: from each face into points spread across the portrait's top edge.
    const top = [...root.querySelectorAll<HTMLElement>(".tp-before .r6-tile")];
    const half = Math.max(P.w / 2 - 16, top.length * 9);
    top.forEach((a, i) => {
      const f = box(a.querySelector(".face")!);
      wires.push({ d: vcurve(f.cx, f.b + 6, spread(P.cx - half, P.cx + half, top.length, i), P.t - 8), kind: a.dataset.kind!, slug: a.dataset.go! });
    });
    // After: one trunk under the buttons, branching out to each face.
    const bot = [...root.querySelectorAll<HTMLElement>(".tp-after .r6-tile")];
    const ty = A.b + 22;
    bot.forEach((a) => {
      const f = box(a.querySelector(".face")!);
      wires.push({ d: vcurve(A.cx, ty, f.cx, f.t - 8, 0.6), kind: a.dataset.kind!, slug: a.dataset.go! });
    });
    setDrawing({
      wires,
      trunk: bot.length ? `M${A.cx} ${A.b + 8}V${ty}` : null,
      pin: bot.length ? { x: A.cx, y: ty } : null,
    });
  }, []);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    window.addEventListener("resize", schedule);
    document.fonts?.ready.then(schedule);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("resize", schedule); };
  }, [layout]);

  const point = (e: React.SyntheticEvent) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>("a[data-kind]");
    setLit(a?.dataset.go ?? null);
  };

  return (
    <section
      ref={rootRef}
      aria-labelledby={labelledBy}
      className={`tp-hero${lit ? " focus" : ""}`}
      onMouseOver={point}
      onMouseLeave={() => setLit(null)}
      onFocus={point}
      onBlur={() => setLit(null)}
    >
      <svg className="r6-wires" aria-hidden="true">
        <defs>
          {/* The head carries its own short stem, so a dashed line never ends in a gap before it. */}
          {(["a", "b"] as const).map((id) => (
            <marker key={id} id={`r6${id}`} viewBox="0 0 14 14" refX="10.5" refY="7" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto">
              <path className={id} d="M4 2.5L12 7L4 11.5M1 7H11" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </marker>
          ))}
        </defs>
        {drawing.wires.map((w) => {
          const taught = w.kind.startsWith("m");
          return (
            <path
              key={`${w.slug}-${w.kind}`}
              className={`r6w${taught ? "" : " inf"}${lit === w.slug ? " on" : ""}`}
              d={w.d}
              markerEnd={`url(#r6${taught ? "a" : "b"})`}
            />
          );
        })}
        {drawing.trunk && <path className="r6w" d={drawing.trunk} />}
        {drawing.pin && <circle className="pin" cx={drawing.pin.x} cy={drawing.pin.y} r="4" />}
      </svg>
      {children}
    </section>
  );
}
