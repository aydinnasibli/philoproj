"use client";
/* eslint-disable react-hooks/set-state-in-effect -- imperative canvas with intentional effect-driven state */

import "./LineageCanvas.css";
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { BookOpen, ChevronLeft, ChevronRight, Sparkle, Split } from "lucide-react";
import type { EraBand, LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import { MyMapButton, MyMapStatus, useMyMap } from "@/components/map-panel/MyMap";
import MapPanel, { MAP_PANEL_W } from "@/components/map-panel/MapPanel";
import ReadingOrderPanel from "./ReadingOrderPanel";
import { getViewedPhilosopherIds } from "@/app/progress/actions";
import Thumb from "@/components/layout/Thumb";

// Loaded on demand (and prefetched when the browser is idle) instead of with the canvas.
const QuizOverlay     = dynamic(() => import("./QuizOverlay"), { ssr: false });
const ComparisonPanel = dynamic(() => import("./ComparisonPanel"), { ssr: false });

type Viewport = { zoom: number; panX: number; panY: number };
type Pos      = { x: number; y: number };
type Mode     = "explore" | "read" | "compare";
type Edge     = { fromId: string; toId: string };
type Layout   = { pos: Record<string, Pos>; labelLeft: Set<string>; contentBottom: number };
type Bead     = { id: string; name: string; slug: string; avatarUrl: string; years: string; dx: number };
type Props    = { schools: SchoolWithPhilosophers[]; nodes: LineageNode[]; eras: EraBand[] };

const viewportTransform = (v: Viewport) => `translate(${v.panX}px, ${v.panY}px) scale(${v.zoom})`;

const CURRENT_YEAR = new Date().getFullYear();

/* Layout, in canvas px at 100% zoom. The canvas is the area right of the sidebar. */
const TOP           = 172; // first row sits below the toolbar and the mode ribbon
const RULER_H       = 76;  // time axis along the bottom: era names over years
const PANEL_W       = MAP_PANEL_W; // the panel on the right; the map shrinks beside it when there is room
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
/** When the rows don't fit, the map is laid out on a canvas 1/s times the screen's width (so more schools share a
 *  row) and stays at full size: the reader moves through it era by era. The first s whose rows fit is used. */
const SPREADS = Array.from({ length: 16 }, (_, i) => Math.round((1 - i * 0.05) * 100) / 100); // 1 … 0.25
const ERA_INSET  = 40;  // an era, once turned to, starts this far from the left edge
const SNAP_RANGE = 160; // a drag or sideways scroll that stops this close to an era's start settles on it

const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "read",    label: "What to read first" },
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

/** A year's x on a canvas `w` px wide. */
function xOnCanvas(scale: { toFrac: (y: number) => number }, w: number, y: number): number {
  return PAD_L + scale.toFrac(y) * (Math.max(PAD_L + 200, w - PAD_R) - PAD_L);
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
  top = TOP,
): Layout {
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

/** How far the map can move: sideways across the whole canvas (up to the edge of an open panel), and up or down
 *  only when the rows run below the ruler or a ribbon pushes them down. Always at full size. */
type Bounds = { minX: number; minY: number; maxY: number };
const clampTo = (b: Bounds, v: Viewport): Viewport => ({
  zoom: 1,
  panX: Math.min(0, Math.max(b.minX, v.panX)),
  panY: Math.min(b.maxY, Math.max(b.minY, v.panY)),
});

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

/** What to read before a school: everything it grew out of, up to three generations back, oldest first,
 *  ending with the school itself. */
const READ_DEPTH = 3;
function readingOrder(target: string, edges: Edge[], schoolMap: Map<string, SchoolWithPhilosophers>): SchoolWithPhilosophers[] {
  const parents = new Map<string, string[]>();
  for (const { fromId, toId } of edges) (parents.get(toId) ?? parents.set(toId, []).get(toId)!).push(fromId);
  const seen = new Set([target]);
  let frontier = [target];
  for (let d = 0; d < READ_DEPTH && frontier.length; d++) {
    const next: string[] = [];
    for (const id of frontier) for (const p of parents.get(id) ?? []) if (!seen.has(p)) { seen.add(p); next.push(p); }
    frontier = next;
  }
  seen.delete(target);
  const year = (s: SchoolWithPhilosophers) => s.startYear ?? 0;
  const before = [...seen].map((id) => schoolMap.get(id)).filter((s): s is SchoolWithPhilosophers => s != null).sort((a, b) => year(a) - year(b));
  const self = schoolMap.get(target);
  return self ? [...before, self] : before;
}

const toggleAttr = (el: Element, name: string, on: boolean) => {
  if (on) el.setAttribute(name, "");
  else el.removeAttribute(name);
};

export default function LineageCanvas({ schools, nodes, eras }: Props) {
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [initialViewport] = useState<Viewport>({ zoom: 1, panX: 0, panY: 0 });

  const [selectedId,     setSelectedId]     = useState<string | null>(null);
  const [dims,           setDims]           = useState({ w: 1360, h: 900 });
  const [mode,           setMode]           = useState<Mode>("explore");
  const [readFor,        setReadFor]        = useState<string | null>(null);
  const [viewed,         setViewed]         = useState<Set<string> | null>(null);
  const [compareA,       setCompareA]       = useState<string | null>(null);
  const [compareB,       setCompareB]       = useState<string | null>(null);
  const map = useMyMap(nodes);
  const [showQuiz,       setShowQuiz]       = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [measureTick,    setMeasureTick]    = useState(0);
  const [spread,         setSpread]         = useState(1);
  const [panning,        setPanning]        = useState(false);
  const [hintGone,       setHintGone]       = useState(false);
  const [eraNav,         setEraNav]         = useState({ cur: 0, atStart: true, atEnd: false, down: false });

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
  const panDragRef     = useRef<{ startMx: number; startMy: number; panX: number; panY: number; pointerId: number } | null>(null);
  const boundsRef      = useRef<Bounds>({ minX: 0, minY: 0, maxY: 0 });
  // Where each era starts on the canvas, and the width of the visible map: for turning and snapping.
  const navRef         = useRef<{ starts: number[]; viewW: number; viewH: number }>({ starts: [], viewW: 0, viewH: 0 });
  const hoveredIdRef        = useRef<string | null>(null);
  const hoveredConnectedRef = useRef<Set<string>>(new Set());
  const hoverEdgeKeysRef    = useRef<Set<string>>(new Set());
  const focusKeysRef        = useRef<Set<string> | null>(null); // What to read first: the lines along the reading order
  const willChangeTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const schoolMapRef        = useRef<Map<string, SchoolWithPhilosophers>>(new Map());
  // Latest-ref pattern: stable [] deps on pointer handlers, always calls current callback
  const applyHoverRef  = useRef<(id: string | null) => void>(() => {});
  const nodeClickRef   = useRef<(id: string) => void>(() => {});

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s._id, s])), [schools]);
  useEffect(() => { schoolMapRef.current = schoolMap; }, [schoolMap]);

  const scale = useMemo(() => buildTimeScale(schools, eras), [schools, eras]);
  const canvasW = dims.w / spread;
  const xOfYear = useCallback(
    (y: number) => xOnCanvas(scale, canvasW, y),
    [scale, canvasW],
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

  const reading = useMemo(
    () => (mode === "read" && readFor ? readingOrder(readFor, edges, schoolMap) : null),
    [mode, readFor, edges, schoolMap],
  );
  const stepOf = useMemo(() => new Map(reading?.map((s, i) => [s._id, i + 1]) ?? []), [reading]);

  // Which thinkers the reader has already opened, to tick them off in the reading order (signed-in only).
  useEffect(() => {
    if (mode !== "read" || viewed) return;
    let live = true;
    getViewedPhilosopherIds().then((ids) => { if (live && ids) setViewed(new Set(ids)); }).catch(() => {});
    return () => { live = false; };
  }, [mode, viewed]);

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
    // The narrowest canvas whose rows all fit above the ruler. Schools still alive keep a row each all the way to
    // today, so on a short screen no width may fit: then the narrowest one with the fewest rows, which scroll.
    let best: { s: number; layout: Layout } | null = null;
    for (const s of SPREADS) {
      const w = dims.w / s;
      const xOf = (y: number) => xOnCanvas(scale, w, y);
      const next = computeLayout(schools, xOf, scale.lo, { w, h: dims.h }, widths,
        (school) => xOf(Math.min(schoolEndYear(school) ?? scale.hi, scale.hi)));
      if (next.contentBottom <= dims.h - RULER_H + 1) { best = { s, layout: next }; break; }
      if (!best || next.contentBottom < best.layout.contentBottom - 1) best = { s, layout: next };
    }
    if (best!.s !== spread) { setSpread(best!.s); return; } // re-runs once the lifelines are drawn for the new width
    posRef.current = best!.layout.pos;
    setLayout(best!.layout);
  }, [schools, scale, dims, measureTick, spread]);


  // Single write path for the camera: transform for the canvas, CSS vars for the ruler and era bands,
  // so the time axis always sits exactly under the schools.
  const commitViewport = useCallback((v: Viewport) => {
    viewportRef.current = v;
    if (transformRef.current) transformRef.current.style.transform = viewportTransform(v);
    const c = containerRef.current;
    if (c) { c.style.setProperty("--vx", String(v.panX)); c.style.setProperty("--vz", String(v.zoom)); }
    // The era the reader is in: the one starting at the left edge, or, once the end is reached, mid-screen.
    const { starts, viewW } = navRef.current;
    const atStart = v.panX >= -1, atEnd = v.panX <= boundsRef.current.minX + 1;
    const at = -v.panX + (atEnd && !atStart ? viewW / 2 : ERA_INSET + 8);
    let cur = 0;
    starts.forEach((x, i) => { if (x <= at) cur = i; });
    const down = v.panY < -8; // scrolled down: schools pass under the page title
    setEraNav((p) => (p.cur === cur && p.atStart === atStart && p.atEnd === atEnd && p.down === down ? p : { cur, atStart, atEnd, down }));
  }, []);

  const clampView = useCallback((v: Viewport) => clampTo(boundsRef.current, v), []);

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

  /* ── Moving through time: one era at a time ── */

  const toEra = useCallback((i: number) => {
    const x = navRef.current.starts[i];
    if (x == null) return;
    setHintGone(true);
    animateViewportTo(clampView({ ...viewportRef.current, panX: -(x - ERA_INSET) }));
  }, [animateViewportTo, clampView]);

  const turnEra = useCallback((dir: 1 | -1) => {
    const v = viewportRef.current, left = -v.panX;
    const targets = navRef.current.starts.map((x) => x - ERA_INSET);
    const t = dir > 0 ? targets.find((x) => x > left + 4) ?? -boundsRef.current.minX : targets.findLast((x) => x < left - 4) ?? 0;
    setHintGone(true);
    animateViewportTo(clampView({ ...v, panX: -t }));
  }, [animateViewportTo, clampView]);

  const turnBack = useCallback(() => turnEra(-1), [turnEra]);
  const turnOn   = useCallback(() => turnEra(1), [turnEra]);

  // After a drag or a sideways scroll, settle on the era whose start is nearest the left edge.
  const snapToEra = useCallback(() => {
    const v = viewportRef.current, left = -v.panX;
    let best: number | null = null;
    for (const x of navRef.current.starts) {
      const t = x - ERA_INSET;
      if (Math.abs(t - left) < SNAP_RANGE && (best == null || Math.abs(t - left) < Math.abs(best - left))) best = t;
    }
    if (best != null) animateViewportTo(clampView({ ...v, panX: -best }));
  }, [animateViewportTo, clampView]);

  // Brings a school into view beside any open panel and above the ruler, unless it is already comfortably on screen.
  const revealSchool = useCallback((id: string) => {
    const p = posRef.current[id];
    if (!p) return;
    const v = viewportRef.current, { viewW: w, viewH: h } = navRef.current;
    const sx = p.x + v.panX, sy = p.y + v.panY;
    const okX = sx >= 48 && sx <= w - 260, okY = sy >= TOP - 40 && sy <= h - LABEL_BLOCK_H;
    if (okX && okY) return;
    animateViewportTo(clampView({
      zoom: 1,
      panX: okX ? v.panX : -(p.x - w * 0.3),
      panY: okY ? v.panY : -(p.y - h / 2),
    }));
  }, [animateViewportTo, clampView]);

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
    if (mode !== "read" || readFor) return; // the reading panel handles Escape itself
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMode("explore");
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mode, readFor]);

  /* ── Edge visuals: written straight to the DOM (no React render per hover) ── */

  const paintEdges = useCallback(() => {
    const hover = hoverEdgeKeysRef.current, focus = focusKeysRef.current;
    for (const [key, el] of edgeElsRef.current) {
      const on = focus?.has(key) ?? false;
      toggleAttr(el, "data-active", hover.has(key) || on);
      toggleAttr(el, "data-dimmed", focus != null && !on);
    }
  }, []);

  // What to read first: only the lines between two schools on the reading list stay in ink.
  useLayoutEffect(() => {
    if (!reading) { focusKeysRef.current = null; paintEdges(); return; }
    const keys = new Set<string>();
    for (const { fromId, toId } of edges) if (stepOf.has(fromId) && stepOf.has(toId)) keys.add(`${fromId}--${toId}`);
    focusKeysRef.current = keys;
    paintEdges();
  }, [reading, stepOf, edges, paintEdges]);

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

  /* ── Pointer: dragging a school up or down, or the map sideways through time ── */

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
    if (!nodeEl) {
      // Anywhere else (and anywhere at all on touch screens) drags the map through time.
      stopCameraAnimation();
      const v = viewportRef.current;
      panDragRef.current = { startMx: e.clientX, startMy: e.clientY, panX: v.panX, panY: v.panY, pointerId: e.pointerId };
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    applyHoverRef.current(null);
    activateWillChange();
    const id = nodeEl.dataset.node!;
    nodeDragRef.current = { id, startMx: e.clientX, startMy: e.clientY, startY: posRef.current[id]?.y ?? 0 };
    setDraggingNodeId(id);
  }, [activateWillChange, isTouch, stopCameraAnimation]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const pan = panDragRef.current;
    if (pan) {
      const dx = e.clientX - pan.startMx, dy = e.clientY - pan.startMy;
      if (!didDragRef.current) {
        if (Math.hypot(dx, dy) < 5) return;
        didDragRef.current = true;
        containerRef.current?.setPointerCapture(pan.pointerId);
        applyHoverRef.current(null);
        activateWillChange();
        setPanning(true);
        setHintGone(true);
      }
      commitViewport(clampView({ zoom: 1, panX: pan.panX + dx, panY: pan.panY + dy }));
      return;
    }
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
  }, [activateWillChange, clampView, commitViewport]);

  const handlePointerUp = useCallback(() => {
    if (panDragRef.current) {
      panDragRef.current = null;
      if (didDragRef.current) { setPanning(false); snapToEra(); }
      return;
    }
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
  }, [snapToEra]);

  const handlePointerLeave = useCallback(() => {
    // With pointer capture active, this only fires when no drag is in progress — safe to clean up
    if (nodeDragRef.current || (panDragRef.current && didDragRef.current)) return;
    panDragRef.current = null;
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
    setReadFor(null);
    setCompareA(null); setCompareB(null);
    setSelectedId(null);
    applyHoverRef.current(null);
    setMode(m);
  }, []);

  // Opens a school's chapter (from the panels or the quiz); the map turns to it (see revealSchool).
  const centerOnNode = useCallback((schoolId: string) => {
    setMode("explore");
    setReadFor(null);
    setCompareA(null); setCompareB(null);
    setSelectedId(schoolId);
  }, []);

  const processNodeClick = useCallback((schoolId: string) => {
    if (mode === "explore") {
      setSelectedId((prev) => (prev === schoolId ? null : schoolId));
    } else if (mode === "read") {
      setReadFor((prev) => (prev === schoolId ? null : schoolId));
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
    } else if (mode === "read") {
      isMarked = readFor === schoolId;
      isDimmed = reading !== null && !stepOf.has(schoolId);
    } else {
      isMarked = compareA === schoolId || compareB === schoolId;
      isDimmed = (compareA !== null || compareB !== null) && !isMarked;
    }
    if (map.mine && !isMarked && !schoolMap.get(schoolId)?.philosophers.some((p) => map.mine!.has(p.slug))) isDimmed = true;
    return { isDimmed, isMarked };
  };

  // The width of map left visible beside an open panel (on narrow screens the panel covers the whole map instead).
  const panelOpen = (mode === "explore" && selectedId !== null) || reading !== null;
  const availW = panelOpen && dims.w - PANEL_W >= MIN_MAP_W ? dims.w - PANEL_W : dims.w;
  // A mode ribbon pushes the map down below it instead of covering the first row.
  const showRibbon = (mode === "read" && !readFor) || (mode === "compare" && !compareA);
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
      const sx = xOfYear(y);
      if (sx - last < 64) continue;
      out.push(y);
      last = sx;
    }
    return out;
  }, [scale, xOfYear]);

  // The camera follows the layout at full size. An open panel covers the map's right side, so the map can move
  // further left to bring its last schools out from under it; a mode ribbon pushes the rows down below it.
  useLayoutEffect(() => {
    const lift = ribbonBottom ? Math.max(0, ribbonBottom - (TOP - TITLE_ABOVE - 12)) : 0;
    boundsRef.current = {
      minX: Math.min(0, availW - canvasW),
      minY: Math.min(0, dims.h - RULER_H - layout.contentBottom),
      maxY: lift,
    };
    navRef.current = { starts: eraSpans.map((e) => e.x), viewW: availW, viewH: dims.h - RULER_H };
    const v = viewportRef.current;
    const target = clampTo(boundsRef.current, { zoom: 1, panX: v.panX, panY: ribbonBottom ? lift : v.panY });
    if (firstFitRef.current) { firstFitRef.current = false; commitViewport(target); }
    else animateViewportTo(target);
  }, [layout, dims, canvasW, availW, ribbonBottom, eraSpans, commitViewport, animateViewportTo]);

  // An opened school (from a click, a panel or the quiz) is brought into view beside its panel.
  const focusId = mode === "explore" ? selectedId : mode === "read" ? readFor : null;
  useEffect(() => { if (focusId) revealSchool(focusId); }, [focusId, revealSchool]);

  // Wheel and trackpad: scrolling either way moves through time (up and down only when the rows overflow).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) return; // pinch and Ctrl + scroll stay the browser's zoom
      if ((e.target as HTMLElement).closest("[role=dialog]")) return;
      e.preventDefault();
      stopCameraAnimation();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? el.clientWidth : 1;
      const v = viewportRef.current, b = boundsRef.current;
      const sideways = Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey;
      setHintGone(true);
      if (!sideways && b.minY < b.maxY) {
        commitViewport(clampView({ ...v, panY: v.panY - e.deltaY * unit }));
        return;
      }
      const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      commitViewport(clampView({ ...v, panX: v.panX - d }));
      setHintGone(true);
      clearTimeout(settle);
      settle = setTimeout(snapToEra, 220);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => { el.removeEventListener("wheel", onWheel); clearTimeout(settle); };
  }, [clampView, commitViewport, snapToEra, stopCameraAnimation]);

  // ← and → turn the page, from the map or from nowhere in particular (not from the panels or the sidebar).
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.key.startsWith("Arrow") || e.altKey || e.ctrlKey || e.metaKey || showQuiz) return;
      const t = e.target as HTMLElement;
      if (t !== document.body && !containerRef.current?.contains(t)) return;
      if (t.closest("input, textarea, select, [contenteditable], [role=dialog]")) return;
      e.preventDefault();
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { turnEra(e.key === "ArrowRight" ? 1 : -1); return; }
      // ↑ and ↓ move two rows, when the rows run below the ruler.
      const v = viewportRef.current;
      animateViewportTo(clampView({ ...v, panY: v.panY + (e.key === "ArrowUp" ? 2 : -2) * ROW_MIN_GAP }));
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [turnEra, showQuiz, animateViewportTo, clampView]);

  const canTurn = canvasW > availW + 1;
  const canMove = canTurn || layout.contentBottom > dims.h - RULER_H + 1;
  useEffect(() => {
    if (!canMove || hintGone) return;
    const t = setTimeout(() => setHintGone(true), 7000);
    return () => clearTimeout(t);
  }, [canMove, hintGone]);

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
      className={`parchment-bg fixed inset-y-0 right-0 left-0 md:left-20 overflow-clip select-none touch-none ${draggingNodeId || panning ? "cursor-grabbing" : canMove ? "cursor-grab" : ""}`}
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
        else if (mode === "read") setReadFor(null);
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

      {/* Page title, pressed into the paper: drawn before the map so its lines and schools pass over it */}
      <div className={`max-lg:sr-only letterpress absolute top-[22px] right-9 z-0 text-right pointer-events-none transition-opacity duration-300 ${eraNav.down ? "opacity-0" : ""}`}>
        <h1 className="font-serif italic font-medium text-[26px] leading-[normal] tracking-[-0.015em] text-zinc-900/70 dark:text-stone-100/55">
          The Lineage of Schools
        </h1>
        <p className="mt-1 font-sans text-xs leading-[normal] tracking-[0.04em] text-zinc-600 dark:text-stone-400">{subtitle}</p>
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

      {/* Canvas layer — schools and inheritance lines */}
      <div
        ref={transformRef}
        style={{ transform: viewportTransform(initialViewport) }}
        className="absolute inset-0 origin-top-left"
      >
        <svg className="absolute top-0 left-0 pointer-events-none overflow-visible" width={canvasW} height={dims.h} aria-hidden="true">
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
          const step = stepOf.get(school._id);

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
              onFocus={(e) => {
                if (!e.currentTarget.matches(":focus-visible")) return;
                revealSchool(school._id);
                if (mode === "explore") applyHover(school._id);
              }}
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
              {/* Its place in the reading order */}
              {step != null && (
                <span aria-hidden="true" className="animate-fade-in-scale absolute -left-[13px] -top-[13px] w-[26px] h-[26px] rounded-full grid place-items-center bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11px] ring-4 ring-stone-100 dark:ring-stone-900 pointer-events-none">
                  {step}
                </span>
              )}
              {/* Title above the line, motto and dates below it. Part of the school's button: the name is what people click. */}
              <div
                ref={(el) => { if (el) labelElsRef.current.set(school._id, el); else labelElsRef.current.delete(school._id); }}
                style={left ? { right: r + LABEL_GAP, top: -TITLE_ABOVE } : { left: r + LABEL_GAP, top: -TITLE_ABOVE }}
                className={`absolute whitespace-nowrap [text-shadow:0_0_6px_var(--color-stone-100),0_0_2px_var(--color-stone-100)] dark:[text-shadow:0_0_6px_var(--color-stone-900),0_0_2px_var(--color-stone-900)] ${left ? "text-right" : "text-left"}`}
              >
                <div data-lc-title className="font-serif italic text-[22px] leading-[24px] tracking-[-0.01em] text-zinc-950/85 dark:text-stone-100/85">
                  {school.title}
                </div>
                <div className={`mt-[22px] flex items-baseline gap-2 ${left ? "justify-end" : ""} `}>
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
                  data-not-mine={map.mine && !map.mine.has(b.slug) ? "" : undefined}
                >
                  <span className="absolute inset-0 rounded-full overflow-hidden grid place-items-center">
                    {b.avatarUrl
                      ? <Thumb src={b.avatarUrl} alt="" px={30} className="object-cover grayscale" />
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
              {id === "read" && <BookOpen size={14} strokeWidth={1.6} aria-hidden="true" />}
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
        <div className="relative">
          <MyMapButton map={map} className="touch-target h-11 px-[18px] text-[12.5px] tracking-[0.04em]" labelClass="max-lg:sr-only" />
          {!showRibbon && <MyMapStatus map={map} className="absolute left-0 top-full mt-2 max-lg:left-auto max-lg:right-0" />}
        </div>
      </div>

      {/* Mode ribbon: what to click next */}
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
          ) : (
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400">What to read first</span>
              <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">
                Click the school you want to understand, and see what to read before it.
              </span>
            </div>
          )}
        </div>
      )}

      {/* How to move, until the reader has moved once */}
      {canMove && !hintGone && (
        <p className="animate-fade-in pointer-events-none absolute bottom-[92px] left-1/2 -translate-x-1/2 z-20 whitespace-nowrap rounded-full border border-zinc-200 dark:border-stone-700 bg-stone-50/92 dark:bg-stone-900/92 px-3.5 py-1.5 font-sans text-[12.5px] text-zinc-600 dark:text-stone-400">
          {isTouch ? "Swipe to move around the map" : `Drag or scroll to move around${canTurn ? " \u00b7 \u2190 \u2192 turn the eras" : ""}`}
        </p>
      )}

      {/* Time axis: the era bands and years under the map, on the same camera as the schools. Each era is a button
          that turns the map to it; the arrows at the ends turn one era back or on. */}
      <section
        data-ui
        aria-label="Eras"
        // Stops at an open panel's edge, so the panel never hides the "next era" arrow.
        style={{ right: dims.w - availW }}
        className="absolute left-0 bottom-0 h-[76px] z-20 overflow-clip bg-stone-50 dark:bg-stone-900 border-t border-zinc-950/8 dark:border-stone-100/10 cursor-default"
      >
        {eraSpans.map((e, i) => (
          <button
            key={e.id}
            type="button"
            title={e.label}
            aria-label={`Go to ${e.label}`}
            aria-current={canTurn && eraNav.cur === i ? "true" : undefined}
            onClick={() => toEra(i)}
            onFocus={(ev) => {
              const r = ev.currentTarget.getBoundingClientRect(), box = ev.currentTarget.parentElement!.getBoundingClientRect();
              if (r.left < box.left || r.left > box.right - 60) toEra(i);
            }}
            style={{ left: atScreen(e.x), width: `calc(${e.w}px * var(--vz))` }}
            className="group absolute inset-y-0 flex flex-col justify-start text-left border-l border-dashed border-zinc-950/10 dark:border-stone-100/10 even:bg-zinc-950/[0.025] dark:even:bg-stone-100/[0.035] aria-[current=true]:bg-zinc-950/[0.055] dark:aria-[current=true]:bg-stone-100/[0.06] cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-600"
          >
            {eraLabelFits(e.label, e.w) && (
              <span className="h-[34px] flex items-center px-2 font-cinzel text-[9.5px] leading-[1.25] tracking-[0.1em] uppercase text-zinc-600 dark:text-stone-400 transition-colors duration-200 group-hover:text-zinc-950 dark:group-hover:text-stone-100 group-aria-[current=true]:text-zinc-950 dark:group-aria-[current=true]:text-stone-100">
                <span className="line-clamp-2">{e.label}</span>
              </span>
            )}
          </button>
        ))}
        <div
          aria-hidden="true"
          style={{ left: atScreen(axisX0), width: `calc(${axisX1 - axisX0}px * var(--vz))` }}
          className="absolute top-[38px] h-px bg-stone-300 dark:bg-stone-600 pointer-events-none"
        />
        {ticks.map((y) => (
          <div key={y} aria-hidden="true" style={{ left: atScreen(xOfYear(y)) }} className="absolute top-[38px] -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
            <i className="w-px h-1.5 bg-stone-400 dark:bg-stone-500" />
            <span className="font-serif italic text-[12.5px] leading-none text-slate-500 dark:text-stone-400 whitespace-nowrap">{tickLabel(y)}</span>
          </div>
        ))}
        {canTurn && ([-1, 1] as const).map((dir) => {
          const disabled = dir < 0 ? eraNav.atStart : eraNav.atEnd;
          return (
            <button
              key={dir}
              type="button"
              aria-label={dir < 0 ? "Previous era" : "Next era"}
              disabled={disabled}
              onClick={dir < 0 ? turnBack : turnOn}
              className={`absolute inset-y-0 ${dir < 0 ? "left-0 border-r" : "right-0 border-l"} w-11 grid place-items-center border-zinc-950/8 dark:border-stone-100/10 bg-stone-50 dark:bg-stone-900 text-zinc-700 dark:text-stone-300 cursor-pointer transition-colors duration-200 hover:bg-stone-100 hover:text-zinc-950 dark:hover:bg-stone-800 dark:hover:text-stone-100 disabled:cursor-default disabled:text-zinc-300 disabled:hover:bg-stone-50 dark:disabled:text-stone-700 dark:disabled:hover:bg-stone-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zinc-600`}
            >
              {dir < 0 ? <ChevronLeft size={18} strokeWidth={1.6} aria-hidden="true" /> : <ChevronRight size={18} strokeWidth={1.6} aria-hidden="true" />}
            </button>
          );
        })}
      </section>

      {/* The school (or a thinker opened from it) */}
      {mode === "explore" && (
        <MapPanel
          open={selectedId ? { kind: "school", id: selectedId } : null}
          mapKind="school"
          nodes={nodes}
          schools={schools}
          onOpen={centerOnNode}
          onClose={() => setSelectedId(null)}
        />
      )}

      {/* Reading order */}
      {reading && readFor && schoolMap.get(readFor) && (
        <ReadingOrderPanel
          target={schoolMap.get(readFor)!}
          steps={reading}
          viewed={viewed}
          onClose={() => setReadFor(null)}
          onOpenChapter={centerOnNode}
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
