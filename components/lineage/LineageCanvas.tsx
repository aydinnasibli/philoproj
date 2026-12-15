"use client";
/* eslint-disable react-hooks/set-state-in-effect -- imperative canvas with intentional effect-driven state */

import "./LineageCanvas.css";
import Image from "next/image";
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { BookOpen, Sparkle, Split, Sprout, X } from "lucide-react";
import type { EraBand, SchoolWithPhilosophers } from "@/lib/types";
import SchoolChapterPanel from "./SchoolChapterPanel";

// Loaded on demand (and prefetched when the browser is idle) instead of with the canvas.
const QuizOverlay     = dynamic(() => import("./QuizOverlay"), { ssr: false });
const ComparisonPanel = dynamic(() => import("./ComparisonPanel"), { ssr: false });

type Viewport = { zoom: number; panX: number; panY: number };
type Pos      = { x: number; y: number };
type Mode     = "explore" | "roots" | "compare";
type Edge     = { fromId: string; toId: string };
type Layout   = { pos: Record<string, Pos>; labelLeft: Set<string>; contentBottom: number };
type Bead     = { id: string; name: string; slug: string; avatarUrl: string; years: string; dx: number };
type Props    = { schools: SchoolWithPhilosophers[]; eras: EraBand[] };

const viewportTransform = (v: Viewport) => `translate(${v.panX}px, ${v.panY}px) scale(${v.zoom})`;

const MIN_ZOOM     = 0.25;
const CURRENT_YEAR = new Date().getFullYear();

/* Layout, in canvas px at 100% zoom. The canvas is the area right of the sidebar. */
const TOP           = 172; // first row sits below the toolbar and the mode ribbon
const RULER_H       = 76;  // time axis along the bottom: era names over years
const PANEL_W       = 420; // the chapter panel on the right; the map shrinks beside it when there is room
const MIN_MAP_W     = 700; // narrower than this beside the panel, the panel overlays the map instead
const LABEL_BLOCK_H = 40;  // room under the lowest row: the tagline line and thinker portraits under the lifeline
const PAD_L         = 64;
const PAD_R         = 200;
const ROW_MIN_GAP   = 84;  // title above the lifeline + tagline below it is ~70px, so rows never overlap
const ROW_MAX_GAP   = 132; // on tall screens the used rows spread out, but no further than this
const SAME_ROW_COST = 1.5; // a school avoids its parent's row (the line would run through the parent's label)
const LABEL_GAP     = 10;  // dot → label
const ROW_CLEARANCE = 28;  // space kept between two labels in the same row
const TITLE_ABOVE   = 36;  // the title sits this far above the lifeline; the tagline just below it
const BEAD_GAP      = 22;  // min distance between two thinker portraits on one lifeline

const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "roots",   label: "Roots & heirs" },
  { id: "compare", label: "Compare two" },
];
const NUM_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const TICK_CANDIDATES = [-600, -500, -400, -300, -200, -100, 1, 250, 500, 750, 1000, 1250, 1500, 1600, 1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000];

/** An era name is shown only if every word fits its band on at most two lines (no clipped or broken words). */
const ERA_CHAR_W = 7;   // ~px per uppercase Cinzel letter at 9.5px with its tracking
function eraLabelFits(label: string, bandW: number): boolean {
  const room = bandW - 16; // px-2 on both sides
  const words = label.split(/\s+/);
  if (Math.max(...words.map((w) => w.length)) * ERA_CHAR_W > room) return false;
  let lines = 1, line = 0;
  for (const w of words) {
    const add = (line ? 1 : 0) + w.length;
    if ((line + add) * ERA_CHAR_W > room) { lines++; line = w.length; } else line += add;
  }
  return lines <= 2;
}
const tickLabel = (y: number) => (y < 0 ? `${-y} BC` : y === 1 ? "AD 1" : `${y}`);

const dotRadius = (s: SchoolWithPhilosophers) => Math.min(10, 6 + s.philosophers.length);

/** Rough label width before the real one can be measured (title, or tagline + dates, whichever is wider). */
const estimateLabelWidth = (s: SchoolWithPhilosophers) =>
  Math.max(s.title.length * 10, (s.tagline?.length ?? 0) * 8 + s.eraRange.length * 6.5 + 16);

/** The year a school ends, read from its date range ("c. 387 BC – AD 529", "c. 430 – 360 BC");
 *  null when it is still alive ("onward", "present"). Falls back to its last thinker's death. */
function schoolEndYear(s: SchoolWithPhilosophers): number | null {
  if (/onward|present|today/i.test(s.eraRange)) return null;
  const parts = s.eraRange.split(/\s*[–—-]\s*/);
  const right = parts[parts.length - 1];
  const n = Number(right.match(/\d+/)?.[0]);
  if (parts.length > 1 && Number.isFinite(n)) return /BC/i.test(right) ? -n : n;
  const deaths = s.philosophers.map((p) => p.deathYear).filter((y): y is number => y != null);
  return deaths.length ? Math.max(...deaths) : (s.startYear ?? 0) + 100;
}

/** When a thinker did their work: about forty, or their life's midpoint if they died young. */
function floruit(m: { birthYear?: number; deathYear?: number }): number | null {
  if (m.birthYear != null) return m.deathYear != null ? Math.min(m.birthYear + 40, (m.birthYear + m.deathYear) / 2 + 10) : m.birthYear + 40;
  return m.deathYear ?? null;
}

type Span = { x0: number; x1: number; end: number | null };

type TimeScale = { lo: number; hi: number; toFrac: (y: number) => number };

/** Time axis through every school's start year. Each gap gets √years + a constant, so quiet centuries shrink
 *  while crowded decades keep enough room to read. */
function buildTimeScale(schools: SchoolWithPhilosophers[], eras: EraBand[]): TimeScale {
  const starts    = schools.map((s) => s.startYear).filter((y): y is number => y != null);
  const eraStarts = eras.map((e) => e.startYear).filter((y): y is number => y != null);
  const lo = Math.min(...starts, ...eraStarts, CURRENT_YEAR - 100) - 30;
  const hi = CURRENT_YEAR;
  const anchors = [...new Set([lo, ...starts.filter((y) => y > lo && y < hi), hi])].sort((a, b) => a - b);
  const cum = [0];
  for (let i = 1; i < anchors.length; i++) cum.push(cum[i - 1] + Math.sqrt(anchors[i] - anchors[i - 1]) + 7);
  const fr = cum.map((c) => c / cum[cum.length - 1]);
  return {
    lo, hi,
    toFrac: (y) => {
      if (y <= lo) return 0;
      if (y >= hi) return 1;
      let i = 1; while (anchors[i] < y) i++;
      return fr[i - 1] + ((y - anchors[i - 1]) / (anchors[i] - anchors[i - 1])) * (fr[i] - fr[i - 1]);
    },
  };
}

/** Left→right by start year; each school takes the free row closest to its parents' rows, so labels never collide
 *  and inheritance lines stay short. Labels near the right edge flip to the left of their dot. When a crowded
 *  stretch needs more rows than fit, rows are added below and the map is scaled down to fit (see fitViewport). */
function computeLayout(
  schools: SchoolWithPhilosophers[],
  xOfYear: (y: number) => number,
  lo: number,
  dims: { w: number; h: number },
  labelW: Map<string, number>,
  endXOf: (s: SchoolWithPhilosophers) => number,
): Layout {
  const top = TOP;
  const bottom = Math.max(top + ROW_MIN_GAP * 2, dims.h - RULER_H - LABEL_BLOCK_H);
  let rows = Math.max(3, Math.min(8, Math.floor((bottom - top) / ROW_MIN_GAP) + 1));
  const xOf = (s: SchoolWithPhilosophers) => xOfYear(s.startYear ?? lo);

  const order = [...schools].sort((a, b) => xOf(a) - xOf(b));
  const rowEnd = new Array<number>(rows).fill(-Infinity);
  const rowOf = new Map<string, number>();
  const xs = new Map<string, number>();
  const labelLeft = new Set<string>();

  for (const s of order) {
    const x = xOf(s), r = dotRadius(s), w = labelW.get(s._id) ?? estimateLabelWidth(s);
    const toRight = x + r + LABEL_GAP + w <= dims.w - 16;
    // A row is taken by the school's whole lifeline and its thinkers, not just its label.
    const lineEnd = Math.max(endXOf(s), x + r + 16 + s.philosophers.length * BEAD_GAP);
    const from = toRight ? x - r : x - r - LABEL_GAP - w;
    const to   = Math.max(toRight ? x + r + LABEL_GAP + w : x + r, lineEnd);
    const parentRows = s.influencedBy.map((p) => rowOf.get(p._id)).filter((k): k is number => k != null);
    const pref = parentRows.length
      ? parentRows.reduce((a, b) => a + b, 0) / parentRows.length
      : (rows - 1) * (rowOf.size === 0 ? 0.25 : 0.5);
    const cost = (k: number) => Math.abs(k - pref) + (parentRows.includes(k) ? SAME_ROW_COST : 0);
    let best = -1;
    for (let k = 0; k < rows; k++) {
      if (rowEnd[k] + ROW_CLEARANCE > from) continue;
      if (best < 0 || cost(k) < cost(best)) best = k;
    }
    if (best < 0) { best = rows++; rowEnd.push(-Infinity); }
    rowEnd[best] = to;
    rowOf.set(s._id, best);
    xs.set(s._id, x);
    if (!toRight) labelLeft.add(s._id);
  }

  // Spread the rows actually used over the available height (centred, gap between the min and max), so tall
  // screens don't leave the lower half empty; if they don't fit, they run on below.
  const used = [...new Set(rowOf.values())].sort((a, b) => a - b);
  const gap = used.length > 1 ? Math.max(ROW_MIN_GAP, Math.min(ROW_MAX_GAP, (bottom - top) / (used.length - 1))) : 0;
  const height = gap * (used.length - 1);
  const start = top + Math.max(0, (bottom - top - height) / 2);
  const pos: Record<string, Pos> = {};
  for (const [id, k] of rowOf) pos[id] = { x: xs.get(id)!, y: start + used.indexOf(k) * gap };
  return { pos, labelLeft, contentBottom: start + height + LABEL_BLOCK_H };
}

/** The only camera: every school on screen. 100%, or scaled down when the rows run below the ruler, or when
 *  the map has to fit into `availW` (the width left beside an open chapter panel). Never panned by hand. */
function fitViewport(layout: Layout, dims: { w: number; h: number }, availW = dims.w, clearTop = 0): Viewport {
  // With a ribbon open, the schools (from just above the first row) must start below `clearTop`.
  const top = clearTop ? TOP - TITLE_ABOVE - 12 : 0;
  const zoomY = (dims.h - RULER_H - (clearTop || 0)) / (layout.contentBottom - top);
  const zoomX = availW / dims.w;
  const zoom = Math.max(MIN_ZOOM, Math.min(1, zoomX, zoomY));
  const panX = zoom >= 0.999 ? 0 : Math.max(0, (availW - dims.w * zoom) / 2);
  const panY = clearTop
    ? Math.max(0, clearTop - top * zoom)
    : zoom >= 0.999 ? 0 : Math.max(0, (dims.h - RULER_H - layout.contentBottom * zoom) / 2);
  return { zoom: zoom >= 0.999 ? 1 : zoom, panX, panY };
}

/** A branch into a school's first dot. While the parent is still alive the branch leaves the parent's
 *  lifeline just before the child begins; once the parent has ended, it leaves from the end of its line. */
function branchPath(p: Pos, rp: number, parent: Span, alive: boolean, q: Pos, rq: number): string {
  const ex = q.x - rq - 2;
  let sx = alive ? Math.max(p.x + rp + 4, q.x - 64) : Math.min(parent.x1, ex - 12);
  if (sx > ex - 12) sx = Math.max(p.x, ex - 12);
  const dx = ex - sx;
  return `M ${sx} ${p.y} C ${sx + dx * 0.6} ${p.y}, ${ex - dx * 0.6} ${q.y}, ${ex} ${q.y}`;
}

/** Whether the parent school was still going when the child began (a living line, not a later revival). */
const isAlive = (parent: Span, child: SchoolWithPhilosophers) => parent.end == null || child.startYear == null || parent.end >= child.startYear;

function buildEdges(schools: SchoolWithPhilosophers[]): Edge[] {
  const seen = new Set<string>();
  const edges: Edge[] = [];
  for (const s of schools) {
    for (const target of s.influencedTo) {
      const key = `${s._id}--${target._id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      edges.push({ fromId: s._id, toId: target._id });
    }
  }
  return edges;
}

type Lineage = {
  root: string;
  /** Every school in the tree, with its generation: negative = earlier roots, 0 = the chosen school, positive = heirs. */
  gen: Map<string, number>;
  /** Edges of the tree, each with its step in the drawing order (oldest generation first). */
  flow: Map<string, number>;
  /** Generations in time order, each a list of school ids sorted by start year. */
  generations: { gen: number; ids: string[] }[];
  roots: number;
  heirs: number;
};

/** Everything a school grew out of (following influences back in time) and everything it went on to shape. */
function buildLineage(root: string, edges: Edge[], schoolMap: Map<string, SchoolWithPhilosophers>): Lineage {
  const parents = new Map<string, string[]>(), children = new Map<string, string[]>();
  for (const { fromId, toId } of edges) {
    (children.get(fromId) ?? children.set(fromId, []).get(fromId)!).push(toId);
    (parents.get(toId) ?? parents.set(toId, []).get(toId)!).push(fromId);
  }
  const walk = (next: Map<string, string[]>, sign: 1 | -1, gen: Map<string, number>) => {
    let frontier = [root], d = 0;
    while (frontier.length) {
      d++;
      const nextFrontier: string[] = [];
      for (const id of frontier) for (const n of next.get(id) ?? []) {
        if (gen.has(n)) continue;
        gen.set(n, sign * d);
        nextFrontier.push(n);
      }
      frontier = nextFrontier;
    }
  };
  const gen = new Map<string, number>([[root, 0]]);
  walk(parents, -1, gen);
  walk(children, 1, gen);

  const minGen = Math.min(...gen.values());
  const flow = new Map<string, number>();
  for (const { fromId, toId } of edges) {
    const gf = gen.get(fromId), gt = gen.get(toId);
    if (gf == null || gt == null) continue;
    // An edge belongs to the tree when it runs along an ancestry line (into an ancestor or the school)
    // or along a line of descent (out of the school or an heir).
    if ((gf < 0 && gt <= 0) || (gf >= 0 && gt > 0)) flow.set(`${fromId}--${toId}`, gf - minGen);
  }

  const byGen = new Map<number, string[]>();
  for (const [id, g] of gen) (byGen.get(g) ?? byGen.set(g, []).get(g)!).push(id);
  const year = (id: string) => schoolMap.get(id)?.startYear ?? 0;
  const generations = [...byGen.entries()]
    .sort((x, y) => x[0] - y[0])
    .map(([g, ids]) => ({ gen: g, ids: ids.sort((x, y) => year(x) - year(y)) }));
  let roots = 0, heirs = 0;
  for (const g of gen.values()) { if (g < 0) roots++; else if (g > 0) heirs++; }
  return { root, gen, flow, generations, roots, heirs };
}

const toggleAttr = (el: Element, name: string, on: boolean) => {
  if (on) el.setAttribute(name, "");
  else el.removeAttribute(name);
};

export default function LineageCanvas({ schools, eras }: Props) {
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [initialViewport] = useState<Viewport>({ zoom: 1, panX: 0, panY: 0 });

  const [selectedId,     setSelectedId]     = useState<string | null>(null);
  const [dims,           setDims]           = useState({ w: 1360, h: 900 });
  const [mode,           setMode]           = useState<Mode>("explore");
  const [treeRoot,       setTreeRoot]       = useState<string | null>(null);
  const [compareA,       setCompareA]       = useState<string | null>(null);
  const [compareB,       setCompareB]       = useState<string | null>(null);
  const [showQuiz,       setShowQuiz]       = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [measureTick,    setMeasureTick]    = useState(0);
  const [cameraZoom,     setCameraZoom]     = useState(1);

  const containerRef   = useRef<HTMLDivElement>(null);
  const transformRef   = useRef<HTMLDivElement>(null);
  const ribbonRef      = useRef<HTMLDivElement>(null);
  const nodeElsRef     = useRef<Map<string, HTMLDivElement>>(new Map());
  const labelElsRef    = useRef<Map<string, HTMLDivElement>>(new Map());
  const edgeElsRef     = useRef<Map<string, SVGPathElement>>(new Map());
  const edgeAdjRef     = useRef<Map<string, string[]>>(new Map());
  const edgeMapRef     = useRef<Map<string, Edge>>(new Map());
  const viewportRef    = useRef<Viewport>(initialViewport);
  const cameraRafRef   = useRef<number | null>(null);
  const firstFitRef    = useRef(true);
  const didDragRef     = useRef(false);
  const handledByPointerRef = useRef(false);
  const nodeDragRef    = useRef<{ id: string; startMx: number; startMy: number; startY: number } | null>(null);
  const hoveredIdRef        = useRef<string | null>(null);
  const hoveredConnectedRef = useRef<Set<string>>(new Set());
  const hoverEdgeKeysRef    = useRef<Set<string>>(new Set());
  const flowRef             = useRef<Map<string, number>>(new Map());
  const willChangeTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const schoolMapRef        = useRef<Map<string, SchoolWithPhilosophers>>(new Map());
  // Latest-ref pattern: stable [] deps on pointer handlers, always calls current callback
  const applyHoverRef  = useRef<(id: string | null) => void>(() => {});
  const nodeClickRef   = useRef<(id: string) => void>(() => {});

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s._id, s])), [schools]);
  useEffect(() => { schoolMapRef.current = schoolMap; }, [schoolMap]);

  const scale = useMemo(() => buildTimeScale(schools, eras), [schools, eras]);
  const xOfYear = useCallback(
    (y: number) => PAD_L + scale.toFrac(y) * (Math.max(PAD_L + 200, dims.w - PAD_R) - PAD_L),
    [scale, dims.w],
  );

  const [layout, setLayout] = useState<Layout>(() => {
    const x0 = (y: number) => PAD_L + scale.toFrac(y) * (1360 - PAD_R - PAD_L);
    return computeLayout(schools, x0, scale.lo, { w: 1360, h: 900 }, new Map(), (s) => x0(schoolEndYear(s) ?? scale.hi));
  });

  // Each school's lifeline, from its founding to its end (or to today, fading, when it is still alive).
  const spans = useMemo(() => {
    const m = new Map<string, Span>();
    for (const s of schools) {
      const end = schoolEndYear(s);
      m.set(s._id, { x0: xOfYear(s.startYear ?? scale.lo), x1: xOfYear(Math.min(end ?? scale.hi, scale.hi)), end });
    }
    return m;
  }, [schools, xOfYear, scale]);
  const spansRef = useRef(spans);
  useEffect(() => { spansRef.current = spans; }, [spans]);

  // Thinkers sit on their school's lifeline at the height of their work, never closer than BEAD_GAP apart.
  const beads = useMemo(() => {
    const m = new Map<string, Bead[]>();
    for (const s of schools) {
      const span = spans.get(s._id)!;
      const r = dotRadius(s);
      const placed = s.philosophers
        .map((ph) => {
          const fl = floruit(ph);
          const x = fl == null ? span.x0 : xOfYear(Math.max(s.startYear ?? fl, Math.min(fl, span.end ?? scale.hi)));
          const years = ph.birthYear != null || ph.deathYear != null
            ? `${ph.birthYear != null ? tickLabel(ph.birthYear) : "?"} – ${ph.deathYear != null ? tickLabel(ph.deathYear) : ""}`
            : "";
          return { id: ph._id, name: ph.name, slug: ph.slug, avatarUrl: ph.avatarUrl, years, dx: x - span.x0 };
        })
        .sort((a, b) => a.dx - b.dx);
      let last = r + 14 - BEAD_GAP;
      for (const b of placed) { b.dx = Math.max(b.dx, last + BEAD_GAP); last = b.dx; }
      m.set(s._id, placed);
    }
    return m;
  }, [schools, spans, xOfYear, scale.hi]);
  const posRef = useRef<Record<string, Pos>>(layout.pos);

  const edges = useMemo(() => buildEdges(schools), [schools]);
  useEffect(() => {
    const adj = new Map<string, string[]>();
    const map = new Map<string, Edge>();
    for (const edge of edges) {
      const key = `${edge.fromId}--${edge.toId}`;
      map.set(key, edge);
      for (const id of [edge.fromId, edge.toId]) {
        if (!adj.has(id)) adj.set(id, []);
        adj.get(id)!.push(key);
      }
    }
    edgeAdjRef.current = adj;
    edgeMapRef.current = map;
  }, [edges]);

  const lineage = useMemo(
    () => (mode === "roots" && treeRoot ? buildLineage(treeRoot, edges, schoolMap) : null),
    [mode, treeRoot, edges, schoolMap],
  );

  // Measured before paint, so nodes and edges aren't first drawn for the default size.
  useLayoutEffect(() => {
    const update = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) setDims({ w: rect.width, h: rect.height });
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Re-measure when any label changes size — e.g. when the web font swaps in after the first paint.
  useEffect(() => {
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setMeasureTick((v) => v + 1));
    });
    for (const el of labelElsRef.current.values()) ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [schools]);

  // Rows depend on real label widths, so measure the rendered labels, then place the schools (before paint).
  useLayoutEffect(() => {
    const widths = new Map<string, number>();
    for (const [id, el] of labelElsRef.current) widths.set(id, el.offsetWidth);
    const next = computeLayout(schools, xOfYear, scale.lo, dims, widths, (s) => spans.get(s._id)?.x1 ?? 0);
    posRef.current = next.pos;
    setLayout(next);
  }, [schools, xOfYear, scale.lo, dims, measureTick, spans]);


  // Single write path for the camera: transform for the canvas, CSS vars for the ruler and era bands,
  // so the time axis always sits exactly under the schools.
  const commitViewport = useCallback((v: Viewport) => {
    viewportRef.current = v;
    if (transformRef.current) transformRef.current.style.transform = viewportTransform(v);
    const c = containerRef.current;
    if (c) { c.style.setProperty("--vx", String(v.panX)); c.style.setProperty("--vz", String(v.zoom)); }
  }, []);

  const stopCameraAnimation = useCallback(() => {
    if (cameraRafRef.current !== null) { cancelAnimationFrame(cameraRafRef.current); cameraRafRef.current = null; }
  }, []);

  // Animated in JS (not a CSS transition) so the ruler and era bands move in step with the canvas.
  const animateViewportTo = useCallback((target: Viewport) => {
    stopCameraAnimation();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { commitViewport(target); return; }
    const from = { ...viewportRef.current };
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 650);
      const e = 1 - Math.pow(1 - t, 4);
      commitViewport({
        zoom: from.zoom + (target.zoom - from.zoom) * e,
        panX: from.panX + (target.panX - from.panX) * e,
        panY: from.panY + (target.panY - from.panY) * e,
      });
      cameraRafRef.current = t < 1 ? requestAnimationFrame(step) : null;
    };
    cameraRafRef.current = requestAnimationFrame(step);
  }, [commitViewport, stopCameraAnimation]);

  // Prefetch the quiz and compare code once the browser is idle, so opening them is instant.
  useEffect(() => {
    const load = () => { void import("./QuizOverlay"); void import("./ComparisonPanel"); };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(load);
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(load, 2000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (mode !== "roots") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTreeRoot(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mode]);

  /* ── Edge visuals: written straight to the DOM (no React render per hover) ── */

  const paintEdges = useCallback(() => {
    const hover = hoverEdgeKeysRef.current, flow = flowRef.current;
    for (const [key, el] of edgeElsRef.current) {
      const step = flow.get(key);
      const active = hover.has(key) || step != null;
      toggleAttr(el, "data-active", active);
      toggleAttr(el, "data-dimmed", flow.size > 0 && step == null);
      toggleAttr(el, "data-flow", step != null);
      if (step != null) el.style.setProperty("--flow-step", String(step));
    }
  }, []);

  // A new tree redraws its lines from the oldest generation forward: restart the animation on every change.
  useLayoutEffect(() => {
    for (const el of edgeElsRef.current.values()) el.removeAttribute("data-flow");
    void transformRef.current?.offsetWidth; // flush styles so re-adding data-flow starts the animation again
    flowRef.current = lineage?.flow ?? new Map();
    paintEdges();
  }, [lineage, paintEdges]);


  // After every render: re-apply the imperative state so it survives reconciliation.
  useLayoutEffect(() => { paintEdges(); });


  /* ── Hover (explore mode) ── */

  const applyHover = useCallback((id: string | null) => {
    const layer = transformRef.current;
    if (!layer) return;
    const prevId = hoveredIdRef.current;
    if (prevId) {
      const prevEl = nodeElsRef.current.get(prevId);
      if (prevEl) { prevEl.removeAttribute("data-hovered"); prevEl.style.zIndex = ""; }
      for (const c of hoveredConnectedRef.current) nodeElsRef.current.get(c)?.removeAttribute("data-connected");
    }
    hoveredIdRef.current = id;
    hoveredConnectedRef.current = new Set();
    hoverEdgeKeysRef.current = new Set();
    if (!id) {
      layer.removeAttribute("data-has-hover");
      paintEdges();
      return;
    }
    layer.setAttribute("data-has-hover", "");
    const el = nodeElsRef.current.get(id);
    if (el) { el.setAttribute("data-hovered", ""); el.style.zIndex = "30"; }
    for (const key of edgeAdjRef.current.get(id) ?? []) {
      const meta = edgeMapRef.current.get(key);
      if (!meta) continue;
      const other = meta.fromId === id ? meta.toId : meta.fromId;
      nodeElsRef.current.get(other)?.setAttribute("data-connected", "");
      hoveredConnectedRef.current.add(other);
      hoverEdgeKeysRef.current.add(key);
    }
    paintEdges();
  }, [paintEdges]);
  useEffect(() => { applyHoverRef.current = applyHover; }, [applyHover]);

  /* ── Pointer: dragging a school up or down (the map itself does not pan or zoom) ── */

  const activateWillChange = useCallback(() => {
    const el = transformRef.current;
    if (!el) return;
    el.style.willChange = "transform";
    if (willChangeTimerRef.current) clearTimeout(willChangeTimerRef.current);
    willChangeTimerRef.current = setTimeout(() => {
      if (transformRef.current) transformRef.current.style.willChange = "auto";
      willChangeTimerRef.current = null;
    }, 300);
  }, []);


  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input, [data-panel], [data-ui]")) return;
    didDragRef.current = false;
    const nodeEl = !isTouch ? (target.closest("[data-node]") as HTMLElement | null) : null;
    if (!nodeEl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    applyHoverRef.current(null);
    activateWillChange();
    const id = nodeEl.dataset.node!;
    nodeDragRef.current = { id, startMx: e.clientX, startMy: e.clientY, startY: posRef.current[id]?.y ?? 0 };
    setDraggingNodeId(id);
  }, [activateWillChange, isTouch]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (nodeDragRef.current) {
      // Left→right is time, so a school can only be moved up or down.
      const { id, startMx, startMy, startY } = nodeDragRef.current;
      const rawDx = e.clientX - startMx, rawDy = e.clientY - startMy;
      if (!didDragRef.current && Math.hypot(rawDx, rawDy) < 5) return;
      didDragRef.current = true;
      const prev = posRef.current[id];
      if (!prev) return;
      const newY = startY + rawDy / viewportRef.current.zoom;
      posRef.current = { ...posRef.current, [id]: { x: prev.x, y: newY } };
      nodeElsRef.current.get(id)?.style.setProperty("--ny", `${newY}px`);
      for (const key of edgeAdjRef.current.get(id) ?? []) {
        const meta = edgeMapRef.current.get(key);
        const fp = meta && posRef.current[meta.fromId], tp = meta && posRef.current[meta.toId];
        const parent = meta && schoolMapRef.current.get(meta.fromId), child = meta && schoolMapRef.current.get(meta.toId);
        const pSpan = meta && spansRef.current.get(meta.fromId);
        if (!fp || !tp || !parent || !child || !pSpan) continue;
        edgeElsRef.current.get(key)?.setAttribute("d", branchPath(fp, dotRadius(parent), pSpan, isAlive(pSpan, child), tp, dotRadius(child)));
      }
    }
  }, []);

  const handlePointerUp = useCallback(() => {
    {
      const clickedNodeId = nodeDragRef.current?.id;
      if (nodeDragRef.current && didDragRef.current) {
        const pos = { ...posRef.current };
        setLayout((prev) => ({ ...prev, pos }));
      }
      if (clickedNodeId && !didDragRef.current) {
        nodeClickRef.current(clickedNodeId);
        handledByPointerRef.current = true;
      }
      nodeDragRef.current = null; setDraggingNodeId(null);
      if (transformRef.current) transformRef.current.style.willChange = "auto";
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    // With pointer capture active, this only fires when no drag is in progress — safe to clean up
    if (nodeDragRef.current) return;
    applyHoverRef.current(null);
    if (transformRef.current) transformRef.current.style.willChange = "auto";
    didDragRef.current = false;
  }, []);

  // Cleanup timers on unmount
  useEffect(() => () => {
    if (willChangeTimerRef.current) clearTimeout(willChangeTimerRef.current);
    if (cameraRafRef.current !== null) cancelAnimationFrame(cameraRafRef.current);
  }, []);

  /* ── Modes ── */

  const switchMode = useCallback((m: Mode) => {
    setTreeRoot(null);
    setCompareA(null); setCompareB(null);
    setSelectedId(null);
    applyHoverRef.current(null);
    setMode(m);
  }, []);

  // Opens a school's chapter (from the panel, the roots ribbon or the quiz). Every school is always on screen.
  const centerOnNode = useCallback((schoolId: string) => {
    setMode("explore");
    setTreeRoot(null);
    setCompareA(null); setCompareB(null);
    setSelectedId(schoolId);
  }, []);

  const processNodeClick = useCallback((schoolId: string) => {
    if (mode === "explore") {
      setSelectedId((prev) => (prev === schoolId ? null : schoolId));
    } else if (mode === "roots") {
      setTreeRoot((prev) => (prev === schoolId ? null : schoolId));
    } else if (mode === "compare") {
      if (!compareA || (compareA && compareB)) { setCompareA(schoolId); setCompareB(null); }
      else if (compareA === schoolId)          { setCompareA(null); }
      else                                     { setCompareB(schoolId); }
    }
  }, [mode, compareA, compareB]);
  useEffect(() => { nodeClickRef.current = processNodeClick; }, [processNodeClick]);

  const handleNodeClick = useCallback((schoolId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (handledByPointerRef.current) { handledByPointerRef.current = false; return; }
    if (didDragRef.current) return;
    processNodeClick(schoolId);
  }, [processNodeClick]);

  const getNodeVisual = (schoolId: string) => {
    let isDimmed = false, isMarked = false;
    if (mode === "explore") {
      isMarked = selectedId === schoolId;
    } else if (mode === "roots") {
      isMarked = treeRoot === schoolId;
      isDimmed = lineage !== null && !lineage.gen.has(schoolId);
    } else {
      isMarked = compareA === schoolId || compareB === schoolId;
      isDimmed = (compareA !== null || compareB !== null) && !isMarked;
    }
    return { isDimmed, isMarked };
  };

  // The camera follows the layout: everything fits, and an open chapter panel makes the map shrink beside it
  // (the ruler moves with it, so years stay under their schools). On narrow screens the panel overlays instead.
  const panelOpen = mode === "explore" && selectedId !== null;
  const availW = panelOpen && dims.w - PANEL_W >= MIN_MAP_W ? dims.w - PANEL_W : dims.w;
  // A mode ribbon pushes the map down below it instead of covering the first row.
  const showRibbon = mode === "roots" || (mode === "compare" && !compareA);
  const [ribbonBottom, setRibbonBottom] = useState(0);
  useLayoutEffect(() => {
    const el = ribbonRef.current;
    if (!showRibbon || !el) { setRibbonBottom(0); return; }
    const measure = () => setRibbonBottom(el.offsetTop + el.offsetHeight + 20);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showRibbon]);

  useLayoutEffect(() => {
    const target = fitViewport(layout, dims, availW, ribbonBottom);
    setCameraZoom(target.zoom);
    if (firstFitRef.current) { firstFitRef.current = false; commitViewport(target); }
    else animateViewportTo(target);
  }, [layout, dims, availW, ribbonBottom, commitViewport, animateViewportTo]);

  /* ── Ruler geometry (canvas px; screen position = panX + x × zoom, applied in CSS) ── */

  const eraSpans = useMemo(() => {
    const sorted = eras.filter((e) => e.startYear != null).sort((a, b) => a.startYear! - b.startYear!);
    return sorted.map((e, i) => {
      const from = Math.max(e.startYear!, i ? sorted[i - 1].endYear ?? sorted[i - 1].startYear! : scale.lo);
      const to = e.endYear ?? sorted[i + 1]?.startYear ?? scale.hi;
      return { id: e._id, label: e.title.replace(/^The\s+/i, ""), x: xOfYear(from), w: Math.max(0, xOfYear(Math.min(to, scale.hi)) - xOfYear(from)) };
    });
  }, [eras, scale, xOfYear]);

  const ticks = useMemo(() => {
    const out: number[] = [];
    let last = -Infinity;
    for (const y of TICK_CANDIDATES) {
      if (y <= scale.lo || y >= scale.hi) continue;
      const sx = xOfYear(y) * cameraZoom;
      if (sx - last < 64) continue;
      out.push(y);
      last = sx;
    }
    return out;
  }, [scale, xOfYear, cameraZoom]);

  const axisX0 = xOfYear(scale.lo), axisX1 = xOfYear(scale.hi);
  const atScreen = (x: number, offset = 0) => `calc(var(--vx) * 1px + ${x}px * var(--vz)${offset ? ` + ${offset}px` : ""})`;


  const earliest = Math.min(...schools.map((s) => s.startYear ?? CURRENT_YEAR));
  const spanYears = Math.max(0, Math.floor((CURRENT_YEAR - earliest) / 100) * 100);
  const subtitle = `${NUM_WORDS[schools.length] ?? schools.length} ${schools.length === 1 ? "school" : "schools"}${spanYears ? `, ${spanYears.toLocaleString("en-US")} years` : ""}. Click one to open its chapter.`;

  const rootStyle = { "--vx": initialViewport.panX, "--vz": initialViewport.zoom } as CSSProperties;
  const pos = layout.pos;

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Philosophy school lineage canvas"
      style={rootStyle}
      className={`parchment-bg fixed inset-y-0 right-0 left-0 md:left-20 overflow-hidden select-none touch-none ${draggingNodeId ? "cursor-grabbing" : ""}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-panel], [data-ui]")) return;
        if (handledByPointerRef.current) { handledByPointerRef.current = false; return; }
        if (didDragRef.current) return;
        if (mode === "explore") setSelectedId(null);
        else if (mode === "roots") setTreeRoot(null);
      }}
    >
      {/* Era bands behind the canvas — they follow the camera horizontally */}
      <div className="absolute inset-x-0 top-0 bottom-[76px] pointer-events-none" aria-hidden="true">
        {eraSpans.map((e) => (
          <div
            key={e.id}
            className="absolute inset-y-0 border-l border-dashed border-zinc-950/8 dark:border-stone-100/8 even:bg-zinc-950/[0.014] dark:even:bg-stone-100/[0.02]"
            style={{ left: atScreen(e.x), width: `calc(${e.w}px * var(--vz))` }}
          />
        ))}
      </div>

      {/* Canvas layer — schools and inheritance lines */}
      <div
        ref={transformRef}
        style={{ transform: viewportTransform(initialViewport) }}
        className="absolute inset-0 origin-top-left"
      >
        <svg className="absolute top-0 left-0 pointer-events-none overflow-visible" width={dims.w} height={dims.h} aria-hidden="true">
          {edges.map((edge) => {
            const fp = pos[edge.fromId], tp = pos[edge.toId];
            const parent = schoolMap.get(edge.fromId), child = schoolMap.get(edge.toId), pSpan = spans.get(edge.fromId);
            if (!fp || !tp || !parent || !child || !pSpan) return null;
            const key = `${edge.fromId}--${edge.toId}`;
            const alive = isAlive(pSpan, child);
            return (
              <path
                key={key}
                data-edge={key}
                data-revival={alive ? undefined : ""}
                d={branchPath(fp, dotRadius(parent), pSpan, alive, tp, dotRadius(child))}
                pathLength={alive ? 1 : undefined}
                ref={(el) => { if (el) edgeElsRef.current.set(key, el); else edgeElsRef.current.delete(key); }}
              />
            );
          })}
        </svg>


        {/* Compare selection rings */}
        {mode === "compare" && [compareA, compareB].map((id, ci) => {
          const p = id ? pos[id] : null;
          if (!id || !p) return null;
          return (
            <div
              key={`compare-ring-${id}-${ci}`}
              style={{ left: p.x, top: p.y }}
              className={`animate-fade-in-scale absolute w-[38px] h-[38px] -ml-[19px] -mt-[19px] rounded-full pointer-events-none z-4 border-2 ${
                ci === 0 ? "border-zinc-950 dark:border-stone-100" : "border-zinc-950/50 dark:border-stone-100/50"
              }`}
            />
          );
        })}

        {/* The school whose roots and heirs are shown */}
        {lineage && pos[lineage.root] && (
          <div
            key={`tree-root-${lineage.root}`}
            style={{ left: pos[lineage.root].x, top: pos[lineage.root].y }}
            className="absolute w-[40px] h-[40px] -ml-[20px] -mt-[20px] rounded-full border-2 border-zinc-950 dark:border-stone-100 pointer-events-none z-4 animate-[pulse-ring_2s_ease-in-out_infinite]"
          />
        )}

        {/* Schools — hover and selection states are data-* attributes written directly (see LineageCanvas.css) */}
        {schools.map((school) => {
          const p = pos[school._id];
          if (!p) return null;
          const { isDimmed, isMarked } = getNodeVisual(school._id);
          const isBeingDragged = draggingNodeId === school._id;
          const left = layout.labelLeft.has(school._id);
          const r = dotRadius(school);
          const span = spans.get(school._id)!;
          const lineW = Math.max(0, span.x1 - span.x0);
          const nodeStyle = { "--nx": `${p.x}px`, "--ny": `${p.y}px` } as CSSProperties;

          return (
            <div
              key={school._id}
              ref={(el) => { if (el) nodeElsRef.current.set(school._id, el); else nodeElsRef.current.delete(school._id); }}
              data-node={school._id}
              data-selected={isMarked ? "" : undefined}
              role="button"
              tabIndex={0}
              aria-label={`${school.title}, ${school.eraRange}`}
              aria-pressed={mode === "explore" ? selectedId === school._id : undefined}
              style={nodeStyle}
              className={`group absolute left-(--nx) top-(--ny) w-0 h-0 select-none focus-visible:outline-none ${
                isBeingDragged ? "cursor-grabbing" : isTouch ? "cursor-pointer" : "cursor-grab"
              } ${isMarked || isBeingDragged ? "z-30" : "z-10"} ${isDimmed ? "opacity-25" : ""}`}
              onPointerEnter={isTouch ? undefined : () => { if (!nodeDragRef.current && mode === "explore") applyHover(school._id); }}
              onPointerLeave={isTouch ? undefined : () => { if (!nodeDragRef.current) applyHover(null); }}
              onClick={(e) => handleNodeClick(school._id, e)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); } }}
              onFocus={(e) => { if (mode === "explore" && e.currentTarget.matches(":focus-visible")) applyHover(school._id); }}
              onBlur={() => { if (hoveredIdRef.current === school._id) applyHover(null); }}
            >
              {/* Lifeline: founding → end; a school still alive fades out toward today */}
              <div
                data-lc-line
                aria-hidden="true"
                style={{ width: lineW, top: -1.5 }}
                className={`absolute left-0 h-[3px] rounded-full ${
                  span.end == null
                    ? "bg-linear-to-r from-zinc-900/80 from-40% to-transparent dark:from-stone-200/80"
                    : "bg-zinc-900/80 dark:bg-stone-200/80"
                }`}
              />
              {span.end != null && lineW > r + 4 && (
                <i aria-hidden="true" style={{ left: lineW - 0.5 }} className="absolute -top-[5px] w-px h-[10px] bg-zinc-900/80 dark:bg-stone-200/80" />
              )}
              <div
                data-lc-dot
                style={{ width: r * 2, height: r * 2, left: -r, top: -r }}
                className="absolute rounded-full bg-zinc-950 dark:bg-stone-200 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-zinc-600 dark:group-focus-visible:outline-zinc-400"
              />
              {/* Title above the line, motto and dates below it */}
              <div
                ref={(el) => { if (el) labelElsRef.current.set(school._id, el); else labelElsRef.current.delete(school._id); }}
                style={left ? { right: r + LABEL_GAP, top: -TITLE_ABOVE } : { left: r + LABEL_GAP, top: -TITLE_ABOVE }}
                className={`absolute whitespace-nowrap pointer-events-none [text-shadow:0_0_6px_var(--color-stone-100),0_0_2px_var(--color-stone-100)] dark:[text-shadow:0_0_6px_var(--color-stone-900),0_0_2px_var(--color-stone-900)] ${left ? "text-right" : "text-left"}`}
              >
                <div data-lc-title className="font-serif italic text-[22px] leading-[24px] tracking-[-0.01em] text-zinc-950/85 dark:text-stone-100/85">
                  {school.title}
                </div>
                <div className={`mt-[22px] flex items-baseline gap-2 ${left ? "justify-end" : ""}`}>
                  {school.tagline && (
                    <span className="font-sans text-[10px] font-semibold tracking-[0.14em] uppercase text-slate-400 dark:text-stone-500">{school.tagline}</span>
                  )}
                  <span className="font-serif italic text-[12.5px] text-slate-500 dark:text-stone-400">{school.eraRange}</span>
                </div>
              </div>
              {/* Thinkers, at the height of their work */}
              {(beads.get(school._id) ?? []).map((b) => (
                <a
                  key={b.id}
                  href={`/philosophers/${b.slug}`}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`${b.name}${b.years ? `, ${b.years}` : ""}`}
                  style={{ left: b.dx - 11 }}
                  className="group/bead absolute -top-[11px] w-[22px] h-[22px] rounded-full ring-2 ring-stone-100 dark:ring-stone-900 bg-zinc-800 dark:bg-stone-700 grid place-items-center font-serif italic text-[11px] text-stone-50 cursor-pointer transition-transform duration-200 hover:scale-[1.35] hover:z-40 focus-visible:scale-[1.35] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-600"
                >
                  <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center">
                    {b.avatarUrl
                      ? <Image src={b.avatarUrl} alt="" fill sizes="30px" className="object-cover grayscale" />
                      : b.name.charAt(0)}
                  </span>
                  <span
                    role="tooltip"
                    className="pointer-events-none absolute left-1/2 bottom-full mb-2 -translate-x-1/2 scale-[0.74] origin-bottom whitespace-nowrap rounded-xs bg-zinc-900 dark:bg-stone-100 px-2 py-1 font-sans not-italic text-[11px] leading-tight text-stone-50 dark:text-zinc-900 opacity-0 transition-opacity duration-150 group-hover/bead:opacity-100 group-focus-visible/bead:opacity-100"
                  >
                    {b.name}{b.years && <span className="ml-1.5 opacity-70">{b.years}</span>}
                  </span>
                </a>
              ))}
            </div>
          );
        })}
      </div>

      {/* Toolbar: modes + quiz */}
      <div data-ui className="absolute top-6 left-7 z-25 flex items-center gap-2.5">
        <div role="group" aria-label="Mode" className="flex p-[3px] border border-stone-300 dark:border-stone-700 rounded-full bg-stone-50/90 dark:bg-stone-900/90 backdrop-blur-[12px]">
          {MODES.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => switchMode(id)}
              aria-pressed={mode === id}
              className={`touch-target h-9 px-4 rounded-full inline-flex items-center gap-[7px] font-sans text-[12.5px] tracking-[0.04em] cursor-pointer transition-colors duration-200 ${
                mode === id
                  ? "bg-zinc-900 text-stone-50 dark:bg-stone-100 dark:text-zinc-950"
                  : "text-zinc-600 dark:text-stone-400 hover:text-zinc-950 dark:hover:text-stone-100"
              }`}
            >
              {id === "roots" && <Sprout size={14} strokeWidth={1.6} aria-hidden="true" />}
              {id === "compare" && <Split size={14} strokeWidth={1.6} aria-hidden="true" />}
              {label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowQuiz(true)}
          className="touch-target h-11 px-[18px] rounded-full border border-zinc-950/18 dark:border-stone-100/18 bg-stone-50/90 dark:bg-stone-900/90 backdrop-blur-[12px] inline-flex items-center gap-2 font-sans text-[12.5px] tracking-[0.04em] text-zinc-900 dark:text-stone-100 cursor-pointer transition-colors duration-200 hover:bg-white dark:hover:bg-stone-800"
        >
          <Sparkle size={15} strokeWidth={1.6} aria-hidden="true" />
          Find my school
        </button>
      </div>

      {/* Page title */}
      <div className="max-lg:sr-only absolute top-6 right-9 z-5 text-right pointer-events-none">
        <h1 className="font-serif italic font-medium text-[40px] leading-none tracking-[-0.02em] text-zinc-950/85 dark:text-stone-100/85">
          The Lineage of Schools
        </h1>
        <p className="font-serif italic text-[15px] text-slate-500 dark:text-stone-400 mt-2">{subtitle}</p>
        <ul aria-label="Legend" className={`mt-3 flex justify-end items-center gap-4 transition-opacity duration-200 ${showRibbon || panelOpen ? "opacity-0" : ""} font-sans text-[10.5px] tracking-[0.06em] text-slate-500 dark:text-stone-400`}>
          <li className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="w-6 h-[3px] rounded-full bg-zinc-900/80 dark:bg-stone-200/80" />A school&rsquo;s lifetime
          </li>
          <li className="inline-flex items-center gap-1.5">
            <svg aria-hidden="true" width="24" height="4"><line x1="0" y1="2" x2="24" y2="2" strokeWidth="1.2" strokeDasharray="2 4" className="stroke-zinc-500 dark:stroke-stone-400" /></svg>Taken up again after it ended
          </li>
          <li className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="w-3 h-3 rounded-full bg-zinc-700 dark:bg-stone-500 ring-2 ring-stone-100 dark:ring-stone-900" />A thinker at their peak
          </li>
        </ul>
      </div>

      {/* Mode ribbon: the roots-and-heirs summary, or what to click next */}
      {showRibbon && (
        <div
          ref={ribbonRef}
          data-ui
          aria-live="polite"
          className="animate-fade-down absolute top-[92px] left-7 z-25 max-w-[min(calc(100%-56px),920px)] px-4 py-3 rounded-md border border-zinc-950/12 dark:border-stone-100/12 bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-[14px] shadow-[0_8px_28px_rgba(17,21,26,0.08)]"
        >
          {mode === "compare" ? (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400">Compare two</span>
              <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">Click two schools to compare them.</span>
            </div>
          ) : !lineage ? (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400">Roots &amp; heirs</span>
              <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">
                Pick any school to see what it grew out of, and what it went on to shape.
              </span>
            </div>
          ) : (
            <RootsSummary lineage={lineage} schoolMap={schoolMap} onPick={setTreeRoot} onRead={centerOnNode} onClear={() => setTreeRoot(null)} />
          )}
        </div>
      )}

      {/* Time axis: the era bands and years under the map, on the same camera as the schools */}
      <section
        data-ui
        aria-label="Time axis"
        className="absolute inset-x-0 bottom-0 h-[76px] z-20 overflow-hidden bg-stone-50 dark:bg-stone-900 border-t border-zinc-950/8 dark:border-stone-100/10 cursor-default"
      >
        {eraSpans.map((e) => (
          <div
            key={e.id}
            title={e.label}
            style={{ left: atScreen(e.x), width: `calc(${e.w}px * var(--vz))` }}
            className="absolute inset-y-0 border-l border-dashed border-zinc-950/10 dark:border-stone-100/10 even:bg-zinc-950/[0.025] dark:even:bg-stone-100/[0.035]"
          >
            {eraLabelFits(e.label, e.w * cameraZoom) && (
              <div className="h-[34px] flex items-center px-2 font-cinzel text-[9.5px] leading-[1.25] tracking-[0.1em] uppercase text-zinc-600 dark:text-stone-400">
                <span className="line-clamp-2">{e.label}</span>
              </div>
            )}
          </div>
        ))}
        <div
          aria-hidden="true"
          style={{ left: atScreen(axisX0), width: `calc(${axisX1 - axisX0}px * var(--vz))` }}
          className="absolute top-[38px] h-px bg-stone-300 dark:bg-stone-600"
        />
        {ticks.map((y) => (
          <div key={y} style={{ left: atScreen(xOfYear(y)) }} className="absolute top-[38px] -translate-x-1/2 flex flex-col items-center gap-1">
            <i aria-hidden="true" className="w-px h-1.5 bg-stone-400 dark:bg-stone-500" />
            <span className="font-serif italic text-[12.5px] leading-none text-slate-500 dark:text-stone-400 whitespace-nowrap">{tickLabel(y)}</span>
          </div>
        ))}
      </section>

      {/* Chapter panel */}
      {mode === "explore" && (
        <SchoolChapterPanel
          school={selectedId ? (schoolMap.get(selectedId) ?? null) : null}
          onClose={() => setSelectedId(null)}
          onNavigate={centerOnNode}
        />
      )}

      {/* Comparison panel */}
      {mode === "compare" && (compareA || compareB) && (
        <ComparisonPanel
          schoolA={compareA ? (schoolMap.get(compareA) ?? null) : null}
          schoolB={compareB ? (schoolMap.get(compareB) ?? null) : null}
          onClose={() => switchMode("explore")}
        />
      )}

      {/* Quiz overlay */}
      {showQuiz && (
        <QuizOverlay
          onClose={() => setShowQuiz(false)}
          onResult={(key) => {
            setShowQuiz(false);
            const school = schools.find((s) => s._id === key || `school-${s.slug}` === key);
            if (school) centerOnNode(school._id);
          }}
        />
      )}
    </div>
  );
}

/** The tree as a sentence of generations: roots → the school → heirs. Any name re-roots the tree on it. */
function RootsSummary({ lineage, schoolMap, onPick, onRead, onClear }: {
  lineage: Lineage;
  schoolMap: Map<string, SchoolWithPhilosophers>;
  onPick: (id: string) => void;
  onRead: (id: string) => void;
  onClear: () => void;
}) {
  const root = schoolMap.get(lineage.root);
  const years = [...lineage.gen.keys()].map((id) => schoolMap.get(id)?.startYear).filter((y): y is number => y != null);
  const span = years.length > 1 ? Math.max(...years) - Math.min(...years) : 0;
  const facts = [
    lineage.roots ? `${lineage.roots} ${lineage.roots === 1 ? "school" : "schools"} before it` : "nothing earlier on this map",
    lineage.heirs ? `${lineage.heirs} after it` : "no heirs here yet",
    span ? `${span.toLocaleString("en-US")} years` : null,
  ].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-4">
        <div className="min-w-0">
          <div className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400">Roots &amp; heirs of</div>
          <div className="flex flex-wrap items-baseline gap-x-2.5">
            <span className="font-serif italic text-[22px] leading-tight text-zinc-950 dark:text-stone-100">{root?.title}</span>
            <span className="font-serif italic text-[14px] text-slate-500 dark:text-stone-400">{facts}</span>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-1 shrink-0">
          <button
            onClick={() => onRead(lineage.root)}
            className="touch-target h-8 px-3 rounded-full inline-flex items-center gap-1.5 border border-zinc-950/15 dark:border-stone-100/15 font-sans text-[12px] text-zinc-800 dark:text-stone-200 cursor-pointer transition-colors hover:bg-zinc-950/5 dark:hover:bg-stone-100/5"
          >
            <BookOpen size={13} strokeWidth={1.6} aria-hidden="true" />
            Read chapter
          </button>
          <button
            onClick={onClear}
            aria-label="Clear"
            className="touch-target w-8 h-8 rounded-full grid place-items-center text-zinc-500 dark:text-stone-400 cursor-pointer transition-colors hover:bg-zinc-950/5 dark:hover:bg-stone-100/5"
          >
            <X size={15} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>
      </div>
      {lineage.generations.length > 1 && (
        <ol aria-label="Generations, oldest first" className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-zinc-950/8 dark:border-stone-100/8 pt-2">
          {lineage.generations.map(({ gen, ids }, i) => (
            <li key={gen} className="inline-flex items-center gap-1">
              {i > 0 && <span aria-hidden="true" className="mx-1.5 w-4 h-px bg-zinc-950/30 dark:bg-stone-100/30" />}
              {ids.map((id, j) => (
                <span key={id} className="inline-flex items-center">
                  {j > 0 && <span aria-hidden="true" className="px-0.5 text-zinc-400 dark:text-stone-500">&amp;</span>}
                  {id === lineage.root ? (
                    <span aria-current="true" className="font-serif italic text-[15px] px-1.5 py-0.5 rounded-xs bg-zinc-900 text-stone-50 dark:bg-stone-100 dark:text-zinc-950">
                      {schoolMap.get(id)?.title}
                    </span>
                  ) : (
                    <button
                      onClick={() => onPick(id)}
                      title={`Show the roots and heirs of ${schoolMap.get(id)?.title}`}
                      className="font-serif italic text-[15px] px-1 rounded-xs text-zinc-800 dark:text-stone-200 cursor-pointer underline decoration-zinc-950/20 dark:decoration-stone-100/20 underline-offset-[3px] hover:decoration-zinc-950/60 hover:bg-zinc-950/5 dark:hover:bg-stone-100/5"
                    >
                      {schoolMap.get(id)?.title}
                    </button>
                  )}
                </span>
              ))}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
