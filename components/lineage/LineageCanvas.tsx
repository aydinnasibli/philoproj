"use client";
/* eslint-disable react-hooks/set-state-in-effect -- imperative canvas with intentional effect-driven state */

import "./LineageCanvas.css";
import Image from "next/image";
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, type CSSProperties } from "react";
import dynamic from "next/dynamic";
import { Minus, Pause, Play, Plus, Route, Sparkle, Split } from "lucide-react";
import type { EraBand, SchoolWithPhilosophers } from "@/lib/types";
import SchoolChapterPanel from "./SchoolChapterPanel";

// Loaded on demand (and prefetched when the browser is idle) instead of with the canvas.
const QuizOverlay     = dynamic(() => import("./QuizOverlay"), { ssr: false });
const ComparisonPanel = dynamic(() => import("./ComparisonPanel"), { ssr: false });

type Viewport = { zoom: number; panX: number; panY: number };
type Pos      = { x: number; y: number };
type Mode     = "explore" | "path" | "compare";
type Edge     = { fromId: string; toId: string };
type Layout   = { pos: Record<string, Pos>; labelLeft: Set<string>; contentBottom: number };
type Props    = { schools: SchoolWithPhilosophers[]; eras: EraBand[] };

const viewportTransform = (v: Viewport) => `translate(${v.panX}px, ${v.panY}px) scale(${v.zoom})`;

const MIN_ZOOM     = 0.25;
const MAX_ZOOM     = 4;
const CURRENT_YEAR = new Date().getFullYear();

/* Layout, in canvas px at 100% zoom. The canvas is the area right of the sidebar. */
const TOP           = 172; // first row sits below the toolbar and the path ribbon
const RULER_H       = 136; // time ruler along the bottom
const LABEL_BLOCK_H = 92;  // room under the lowest row for its label (title, tagline, faces)
const PAD_L         = 64;
const PAD_R         = 200;
const ROW_MIN_GAP   = 88;  // a label block is ~75px tall, so rows never overlap vertically
const ROW_MAX_GAP   = 150; // on tall screens the used rows spread out, but no further than this
const SAME_ROW_COST = 1.5; // a school avoids its parent's row (the line would run through the parent's label)
const LABEL_GAP     = 14;  // dot → label
const ROW_CLEARANCE = 28;  // space kept between two labels in the same row
const MAX_FACES     = 5;

const MODES: { id: Mode; label: string }[] = [
  { id: "explore", label: "Explore" },
  { id: "path",    label: "Trace a path" },
  { id: "compare", label: "Compare two" },
];
const NUM_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const TICK_CANDIDATES = [-600, -500, -400, -300, -200, -100, 1, 250, 500, 750, 1000, 1250, 1500, 1600, 1650, 1700, 1750, 1800, 1850, 1900, 1950, 2000];

function formatHistoryYear(y: number): string {
  return y < 0 ? `${Math.abs(y)} BC` : `AD ${y}`;
}
const tickLabel = (y: number) => (y < 0 ? `${-y} BC` : y === 1 ? "AD 1" : `${y}`);

const dotRadius = (s: SchoolWithPhilosophers) => Math.min(20, 9 + s.philosophers.length * 2.5);

/** Rough label width before the real one can be measured (title, tagline or faces, whichever is widest). */
const estimateLabelWidth = (s: SchoolWithPhilosophers) =>
  Math.max(s.title.length * 10.5, (s.tagline?.length ?? 0) * 8.4, Math.min(s.philosophers.length, MAX_FACES) * 16 + 6);

type TimeScale = { lo: number; hi: number; toFrac: (y: number) => number; fromFrac: (f: number) => number };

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
    fromFrac: (f) => {
      if (f <= 0) return lo;
      if (f >= 1) return hi;
      let i = 1; while (fr[i] < f) i++;
      return anchors[i - 1] + ((f - fr[i - 1]) / (fr[i] - fr[i - 1])) * (anchors[i] - anchors[i - 1]);
    },
  };
}

/** Left→right by start year; each school takes the free row closest to its parents' rows, so labels never collide
 *  and inheritance lines stay short. Labels near the right edge flip to the left of their dot. When a crowded
 *  stretch needs more rows than fit, rows are added below and the view starts zoomed out (see fitViewport). */
function computeLayout(
  schools: SchoolWithPhilosophers[],
  xOfYear: (y: number) => number,
  lo: number,
  dims: { w: number; h: number },
  labelW: Map<string, number>,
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
    const from = toRight ? x - r : x - r - LABEL_GAP - w;
    const to   = toRight ? x + r + LABEL_GAP + w : x + r;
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

/** The camera that shows every school: 100%, or zoomed out (centred) when the rows run below the ruler. */
function fitViewport(layout: Layout, dims: { w: number; h: number }): Viewport {
  const zoom = Math.max(MIN_ZOOM, Math.min(1, (dims.h - RULER_H) / layout.contentBottom));
  return zoom >= 0.999 ? { zoom: 1, panX: 0, panY: 0 } : { zoom, panX: (dims.w * (1 - zoom)) / 2, panY: 0 };
}

/** Horizontal S-curve that stops just short of the target dot, leaving room for the arrowhead. */
function edgePath(p: Pos, q: Pos, targetR: number): string {
  const dir = q.x >= p.x ? 1 : -1;
  const ex = q.x - dir * (targetR + 6);
  const dx = ex - p.x;
  return `M ${p.x} ${p.y} C ${p.x + dx * 0.5} ${p.y}, ${ex - dx * 0.5} ${q.y}, ${ex} ${q.y}`;
}

function computeTimelineDashoffset(year: number, fromYear: number | undefined, toYear: number | undefined): number {
  if (fromYear != null && toYear != null) {
    if (fromYear <= toYear) {
      if (year < fromYear) return 1;
      if (year < toYear) return 1 - (year - fromYear) / (toYear - fromYear);
      return 0;
    }
    return year >= fromYear ? 0 : 1;
  }
  return ((fromYear ?? -Infinity) > year || (toYear ?? -Infinity) > year) ? 1 : 0;
}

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

function bfsPath(from: string, to: string, adj: Map<string, string[]>): string[] | null {
  if (from === to) return [from];
  const parent = new Map<string, string>();
  const visited = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) {
      const path: string[] = [];
      let node: string | undefined = to;
      while (node !== undefined) { path.unshift(node); node = parent.get(node); }
      return path;
    }
    for (const nb of adj.get(cur) ?? []) {
      if (!visited.has(nb)) { visited.add(nb); parent.set(nb, cur); queue.push(nb); }
    }
  }
  return null;
}

const toggleAttr = (el: Element, name: string, on: boolean) => {
  if (on) el.setAttribute(name, "");
  else el.removeAttribute(name);
};
const zoomBucketOf = (z: number) => Math.max(0.25, Math.round(z * 4) / 4);

export default function LineageCanvas({ schools, eras }: Props) {
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  const [initialViewport] = useState<Viewport>({ zoom: 1, panX: 0, panY: 0 });

  const [selectedId,     setSelectedId]     = useState<string | null>(null);
  const [isDragging,     setIsDragging]     = useState(false);
  const [dims,           setDims]           = useState({ w: 1360, h: 900 });
  const [mode,           setMode]           = useState<Mode>("explore");
  const [pathA,          setPathA]          = useState<string | null>(null);
  const [pathB,          setPathB]          = useState<string | null>(null);
  const [pathResult,     setPathResult]     = useState<string[] | null>(null);
  const [pathNoRoute,    setPathNoRoute]    = useState(false);
  const [compareA,       setCompareA]       = useState<string | null>(null);
  const [compareB,       setCompareB]       = useState<string | null>(null);
  const [showQuiz,       setShowQuiz]       = useState(false);
  const [scrubYear,      setScrubYear]      = useState(CURRENT_YEAR);
  const [isPlaying,      setIsPlaying]      = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [zoomBucket,     setZoomBucket]     = useState(1);
  const [measureTick,    setMeasureTick]    = useState(0);

  const containerRef   = useRef<HTMLDivElement>(null);
  const transformRef   = useRef<HTMLDivElement>(null);
  const nodeElsRef     = useRef<Map<string, HTMLDivElement>>(new Map());
  const labelElsRef    = useRef<Map<string, HTMLDivElement>>(new Map());
  const edgeElsRef     = useRef<Map<string, SVGPathElement>>(new Map());
  const edgeAdjRef     = useRef<Map<string, string[]>>(new Map());
  const edgeMapRef     = useRef<Map<string, Edge>>(new Map());
  const edgeYearsRef   = useRef(new Map<string, { fromYear?: number; toYear?: number }>());
  const viewportRef    = useRef<Viewport>(initialViewport);
  const zoomBucketRef  = useRef(1);
  const cameraRafRef   = useRef<number | null>(null);
  const userMovedRef   = useRef(false); // until the reader pans or zooms, the camera keeps fitting the layout
  const isDraggingRef  = useRef(false);
  const didDragRef     = useRef(false);
  const handledByPointerRef = useRef(false);
  const dragStart      = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const nodeDragRef    = useRef<{ id: string; startMx: number; startMy: number; startY: number } | null>(null);
  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef       = useRef<{ dist: number } | null>(null);
  const hoveredIdRef        = useRef<string | null>(null);
  const hoveredConnectedRef = useRef<Set<string>>(new Set());
  const hoverEdgeKeysRef    = useRef<Set<string>>(new Set());
  const pathEdgeKeysRef     = useRef<Set<string>>(new Set());
  const undrawnRef          = useRef<Set<string>>(new Set());
  const willChangeTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playRafRef          = useRef<number | null>(null);
  const playLastTsRef       = useRef<number | null>(null);
  const frameCountRef       = useRef(0);
  const scrubYearRef        = useRef(scrubYear);
  const schoolMapRef        = useRef<Map<string, SchoolWithPhilosophers>>(new Map());
  // Latest-ref pattern: stable [] deps on pointer handlers, always calls current callback
  const applyHoverRef  = useRef<(id: string | null) => void>(() => {});
  const commitViewportRef = useRef<(v: Viewport) => void>(() => {});
  const nodeClickRef   = useRef<(id: string) => void>(() => {});

  const schoolMap = useMemo(() => new Map(schools.map((s) => [s._id, s])), [schools]);
  useEffect(() => { schoolMapRef.current = schoolMap; }, [schoolMap]);
  useEffect(() => { scrubYearRef.current = scrubYear; }, [scrubYear]);

  const scale = useMemo(() => buildTimeScale(schools, eras), [schools, eras]);
  const xOfYear = useCallback(
    (y: number) => PAD_L + scale.toFrac(y) * (Math.max(PAD_L + 200, dims.w - PAD_R) - PAD_L),
    [scale, dims.w],
  );

  const [layout, setLayout] = useState<Layout>(() =>
    computeLayout(schools, (y) => PAD_L + scale.toFrac(y) * (1360 - PAD_R - PAD_L), scale.lo, { w: 1360, h: 900 }, new Map()),
  );
  const posRef = useRef<Record<string, Pos>>(layout.pos);

  const edges = useMemo(() => buildEdges(schools), [schools]);
  useEffect(() => {
    const adj = new Map<string, string[]>();
    const map = new Map<string, Edge>();
    const years = new Map<string, { fromYear?: number; toYear?: number }>();
    for (const edge of edges) {
      const key = `${edge.fromId}--${edge.toId}`;
      map.set(key, edge);
      years.set(key, { fromYear: schoolMap.get(edge.fromId)?.startYear, toYear: schoolMap.get(edge.toId)?.startYear });
      for (const id of [edge.fromId, edge.toId]) {
        if (!adj.has(id)) adj.set(id, []);
        adj.get(id)!.push(key);
      }
    }
    edgeAdjRef.current = adj;
    edgeMapRef.current = map;
    edgeYearsRef.current = years;
  }, [edges, schoolMap]);

  const schoolAdj = useMemo(() => {
    const adj = new Map<string, string[]>();
    for (const s of schools) {
      if (!adj.has(s._id)) adj.set(s._id, []);
      for (const t of s.influencedTo) {
        adj.get(s._id)!.push(t._id);
        if (!adj.has(t._id)) adj.set(t._id, []);
        adj.get(t._id)!.push(s._id);
      }
    }
    return adj;
  }, [schools]);

  const pathIds = useMemo(() => (pathResult ? new Set(pathResult) : new Set<string>()), [pathResult]);
  const pathEdgeKeys = useMemo(() => {
    const set = new Set<string>();
    if (!pathResult) return set;
    for (let i = 0; i < pathResult.length - 1; i++) {
      set.add(`${pathResult[i]}--${pathResult[i + 1]}`);
      set.add(`${pathResult[i + 1]}--${pathResult[i]}`);
    }
    return set;
  }, [pathResult]);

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
    const next = computeLayout(schools, xOfYear, scale.lo, dims, widths);
    posRef.current = next.pos;
    setLayout(next);
  }, [schools, xOfYear, scale.lo, dims, measureTick]);

  // Keep everything in view until the reader takes over the camera.
  useLayoutEffect(() => {
    if (!userMovedRef.current) commitViewportRef.current(fitViewport(layout, dims));
  }, [layout, dims]);

  // Single write path for the camera: transform for the canvas, CSS vars for the ruler and era bands.
  const commitViewport = useCallback((v: Viewport) => {
    viewportRef.current = v;
    if (transformRef.current) transformRef.current.style.transform = viewportTransform(v);
    const c = containerRef.current;
    if (c) { c.style.setProperty("--vx", String(v.panX)); c.style.setProperty("--vz", String(v.zoom)); }
    const bucket = zoomBucketOf(v.zoom);
    if (bucket !== zoomBucketRef.current) { zoomBucketRef.current = bucket; setZoomBucket(bucket); }
  }, []);

  useLayoutEffect(() => { commitViewportRef.current = commitViewport; }, [commitViewport]);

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
    if (mode !== "path") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setPathA(null); setPathB(null); setPathResult(null); setPathNoRoute(false); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mode]);

  /* ── Edge + timeline visuals: written straight to the DOM (no React render per hover or per frame) ── */

  const paintEdges = useCallback(() => {
    const hover = hoverEdgeKeysRef.current, path = pathEdgeKeysRef.current, undrawn = undrawnRef.current;
    for (const [key, el] of edgeElsRef.current) {
      const active = hover.has(key) || path.has(key);
      toggleAttr(el, "data-active", active);
      toggleAttr(el, "data-dimmed", path.size > 0 && !path.has(key));
      if (undrawn.has(key)) el.removeAttribute("marker-end");
      else el.setAttribute("marker-end", active ? "url(#lc-arrow-active)" : "url(#lc-arrow)");
    }
  }, []);

  const applyTimelineToDOM = useCallback((year: number) => {
    const on = year < CURRENT_YEAR - 0.5;
    for (const [id, el] of nodeElsRef.current) {
      const start = schoolMapRef.current.get(id)?.startYear;
      toggleAttr(el, "data-timeline-hidden", on && start != null && start > year);
    }
    const undrawn = new Set<string>();
    for (const [key, el] of edgeElsRef.current) {
      const { fromYear, toYear } = edgeYearsRef.current.get(key) ?? {};
      const offset = on ? computeTimelineDashoffset(year, fromYear, toYear) : 0;
      el.setAttribute("stroke-dashoffset", String(offset));
      if (offset > 0.001) undrawn.add(key);
    }
    undrawnRef.current = undrawn;
    paintEdges();
  }, [paintEdges]);

  // After every render: re-apply the imperative state so it survives reconciliation.
  useLayoutEffect(() => { pathEdgeKeysRef.current = mode === "path" ? pathEdgeKeys : new Set(); });
  useLayoutEffect(() => { applyTimelineToDOM(scrubYearRef.current); });

  // Playback moves at a steady speed along the ruler (not in years), so every era takes its on-screen share.
  useEffect(() => {
    if (!isPlaying) {
      if (playRafRef.current !== null) { cancelAnimationFrame(playRafRef.current); playRafRef.current = null; }
      playLastTsRef.current = null;
      return;
    }
    frameCountRef.current = 0;
    const FRACTION_PER_SECOND = 0.07; // whole ruler in ~14s
    const tick = (timestamp: number) => {
      if (playLastTsRef.current !== null) {
        const delta = Math.min((timestamp - playLastTsRef.current) / 1000, 0.1);
        const f = scale.toFrac(scrubYearRef.current) + FRACTION_PER_SECOND * delta;
        const nextYear = f >= 1 ? CURRENT_YEAR : scale.fromFrac(f);
        scrubYearRef.current = nextYear;
        applyTimelineToDOM(nextYear);
        frameCountRef.current = (frameCountRef.current + 1) % 4;
        if (frameCountRef.current === 0 || nextYear >= CURRENT_YEAR) setScrubYear(nextYear);
        if (nextYear >= CURRENT_YEAR) { setIsPlaying(false); return; }
      }
      playLastTsRef.current = timestamp;
      playRafRef.current = requestAnimationFrame(tick);
    };
    playRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (playRafRef.current !== null) { cancelAnimationFrame(playRafRef.current); playRafRef.current = null; }
      playLastTsRef.current = null;
    };
  }, [isPlaying, scale, applyTimelineToDOM]);

  const togglePlay = useCallback(() => {
    if (isPlaying) { setIsPlaying(false); return; }
    if (scrubYearRef.current >= CURRENT_YEAR - 0.5) {
      scrubYearRef.current = scale.lo;
      setScrubYear(scale.lo);
      applyTimelineToDOM(scale.lo);
    }
    setIsPlaying(true);
  }, [isPlaying, scale.lo, applyTimelineToDOM]);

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

  /* ── Pointer: pan, pinch-zoom, and dragging a school up or down ── */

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

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-panel]")) return;
      e.preventDefault();
      userMovedRef.current = true;
      activateWillChange();
      stopCameraAnimation();
      const rect = el.getBoundingClientRect();
      const v = viewportRef.current;
      const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v.zoom * (1 - e.deltaY * 0.001)));
      const ratio = newZoom / v.zoom;
      const mx = e.clientX - rect.left, my = e.clientY - rect.top;
      commitViewport({ zoom: newZoom, panX: mx * (1 - ratio) + v.panX * ratio, panY: my * (1 - ratio) + v.panY * ratio });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [activateWillChange, commitViewport, stopCameraAnimation]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("a, button, input, [data-panel], [data-ui]")) return;
    stopCameraAnimation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.current.size === 2) {
      activateWillChange();
      const pts = [...activePointers.current.values()];
      pinchRef.current = { dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) };
      nodeDragRef.current = null; isDraggingRef.current = false; setIsDragging(false); setDraggingNodeId(null);
      return;
    }
    didDragRef.current = false;
    applyHoverRef.current(null);
    activateWillChange();
    const nodeEl = !isTouch ? (target.closest("[data-node]") as HTMLElement | null) : null;
    if (nodeEl) {
      const id = nodeEl.dataset.node!;
      nodeDragRef.current = { id, startMx: e.clientX, startMy: e.clientY, startY: posRef.current[id]?.y ?? 0 };
      setDraggingNodeId(id);
    } else {
      isDraggingRef.current = true; setIsDragging(true);
      const v = viewportRef.current;
      dragStart.current = { x: e.clientX, y: e.clientY, panX: v.panX, panY: v.panY };
    }
  }, [activateWillChange, isTouch, stopCameraAnimation]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.current.size === 2 && pinchRef.current) {
      const pts = [...activePointers.current.values()];
      const newDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left, my = (pts[0].y + pts[1].y) / 2 - rect.top;
      const v = viewportRef.current;
      userMovedRef.current = true;
      const newZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v.zoom * (newDist / pinchRef.current.dist)));
      const ratio = newZoom / v.zoom;
      commitViewport({ zoom: newZoom, panX: mx * (1 - ratio) + v.panX * ratio, panY: my * (1 - ratio) + v.panY * ratio });
      pinchRef.current.dist = newDist;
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
        const target = meta && schoolMapRef.current.get(meta.toId);
        if (!fp || !tp || !target) continue;
        edgeElsRef.current.get(key)?.setAttribute("d", edgePath(fp, tp, dotRadius(target)));
      }
      return;
    }
    if (isDraggingRef.current) {
      const rawDx = e.clientX - dragStart.current.x;
      const rawDy = e.clientY - dragStart.current.y;
      if (Math.hypot(rawDx, rawDy) >= 8) { didDragRef.current = true; userMovedRef.current = true; }
      commitViewport({ ...viewportRef.current, panX: dragStart.current.panX + rawDx, panY: dragStart.current.panY + rawDy });
    }
  }, [commitViewport]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) pinchRef.current = null;
    if (activePointers.current.size === 0) {
      const clickedNodeId = nodeDragRef.current?.id;
      if (nodeDragRef.current && didDragRef.current) {
        const pos = { ...posRef.current };
        setLayout((prev) => ({ ...prev, pos }));
      }
      if (clickedNodeId && !didDragRef.current) {
        nodeClickRef.current(clickedNodeId);
        handledByPointerRef.current = true;
      }
      nodeDragRef.current = null; isDraggingRef.current = false; setIsDragging(false); setDraggingNodeId(null);
      if (transformRef.current) transformRef.current.style.willChange = "auto";
    }
  }, []);

  const handlePointerLeave = useCallback(() => {
    // With pointer capture active, this only fires when no drag is in progress — safe to clean up
    if (isDraggingRef.current || nodeDragRef.current) return;
    applyHoverRef.current(null);
    if (transformRef.current) transformRef.current.style.willChange = "auto";
    activePointers.current.clear();
    pinchRef.current = null;
    didDragRef.current = false;
  }, []);

  // Cleanup timers on unmount
  useEffect(() => () => {
    if (willChangeTimerRef.current) clearTimeout(willChangeTimerRef.current);
    if (cameraRafRef.current !== null) cancelAnimationFrame(cameraRafRef.current);
    if (playRafRef.current !== null) cancelAnimationFrame(playRafRef.current);
  }, []);

  /* ── Modes ── */

  const switchMode = useCallback((m: Mode) => {
    setPathA(null); setPathB(null); setPathResult(null); setPathNoRoute(false);
    setCompareA(null); setCompareB(null);
    setSelectedId(null);
    applyHoverRef.current(null);
    setMode(m);
  }, []);

  // Selects a school (from the panel, the path ribbon or the quiz); the camera only moves if it's off screen.
  const centerOnNode = useCallback((schoolId: string) => {
    const p = posRef.current[schoolId];
    if (p) {
      const v = viewportRef.current;
      const sx = v.panX + p.x * v.zoom, sy = v.panY + p.y * v.zoom;
      const right = dims.w - 440; // the chapter panel covers the right edge
      if (sx < 40 || sx > right || sy < TOP - 40 || sy > dims.h - RULER_H - 40) {
        animateViewportTo({ zoom: v.zoom, panX: right / 2 - p.x * v.zoom, panY: (dims.h - RULER_H) / 2 - p.y * v.zoom });
      }
    }
    setMode("explore");
    setPathA(null); setPathB(null); setPathResult(null); setPathNoRoute(false);
    setCompareA(null); setCompareB(null);
    setSelectedId(schoolId);
  }, [dims, animateViewportTo]);

  const processNodeClick = useCallback((schoolId: string) => {
    if (mode === "explore") {
      setSelectedId((prev) => (prev === schoolId ? null : schoolId));
    } else if (mode === "path") {
      if (!pathA || pathB !== null) {
        setPathA(schoolId); setPathB(null); setPathResult(null); setPathNoRoute(false);
      } else if (pathA === schoolId) {
        setPathA(null);
      } else {
        setPathB(schoolId);
        const result = bfsPath(pathA, schoolId, schoolAdj);
        if (result) { setPathResult(result); setPathNoRoute(false); }
        else        { setPathResult(null);   setPathNoRoute(true);  }
      }
    } else if (mode === "compare") {
      if (!compareA || (compareA && compareB)) { setCompareA(schoolId); setCompareB(null); }
      else if (compareA === schoolId)          { setCompareA(null); }
      else                                     { setCompareB(schoolId); }
    }
  }, [mode, pathA, pathB, compareA, compareB, schoolAdj]);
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
    } else if (mode === "path") {
      if (pathResult) { isMarked = pathIds.has(schoolId); isDimmed = !isMarked; }
      else            { isMarked = pathA === schoolId; isDimmed = pathA !== null && pathA !== schoolId; }
    } else {
      isMarked = compareA === schoolId || compareB === schoolId;
      isDimmed = (compareA !== null || compareB !== null) && !isMarked;
    }
    return { isDimmed, isMarked };
  };

  const zoomBy = useCallback((factor: number) => {
    userMovedRef.current = true;
    const v = viewportRef.current;
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, v.zoom * factor));
    const ratio = zoom / v.zoom;
    const mx = dims.w / 2, my = (dims.h - RULER_H) / 2;
    animateViewportTo({ zoom, panX: mx * (1 - ratio) + v.panX * ratio, panY: my * (1 - ratio) + v.panY * ratio });
  }, [dims, animateViewportTo]);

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
      const sx = xOfYear(y) * zoomBucket;
      if (sx - last < 64) continue;
      out.push(y);
      last = sx;
    }
    return out;
  }, [scale, xOfYear, zoomBucket]);

  const axisX0 = xOfYear(scale.lo), axisX1 = xOfYear(scale.hi);
  const atScreen = (x: number, offset = 0) => `calc(var(--vx) * 1px + ${x}px * var(--vz)${offset ? ` + ${offset}px` : ""})`;

  const showingAll = scrubYear >= CURRENT_YEAR - 0.5;
  const shownCount = showingAll ? schools.length : schools.filter((s) => s.startYear == null || s.startYear <= scrubYear).length;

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
      className={`parchment-bg fixed inset-y-0 right-0 left-0 md:left-20 overflow-hidden select-none touch-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("[data-panel], [data-ui]")) return;
        if (handledByPointerRef.current) { handledByPointerRef.current = false; return; }
        if (!didDragRef.current && mode === "explore") setSelectedId(null);
      }}
    >
      {/* Era bands behind the canvas — they follow the camera horizontally */}
      <div className="absolute inset-x-0 top-0 bottom-[136px] pointer-events-none" aria-hidden="true">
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
          <defs>
            <marker id="lc-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 1 9 5 0 9" fill="none" strokeWidth="1.4" className="stroke-zinc-500 dark:stroke-stone-400" />
            </marker>
            <marker id="lc-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="10" markerHeight="10" markerUnits="userSpaceOnUse" orient="auto-start-reverse">
              <path d="M0 1 9 5 0 9" fill="none" strokeWidth="1.6" className="stroke-zinc-900 dark:stroke-stone-100" />
            </marker>
          </defs>
          {edges.map((edge) => {
            const fp = pos[edge.fromId], tp = pos[edge.toId], target = schoolMap.get(edge.toId);
            if (!fp || !tp || !target) return null;
            const key = `${edge.fromId}--${edge.toId}`;
            return (
              <path
                key={key}
                data-edge={key}
                d={edgePath(fp, tp, dotRadius(target))}
                pathLength={1}
                strokeDasharray={1}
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
              className={`animate-fade-in-scale absolute w-[70px] h-[70px] -ml-[35px] -mt-[35px] rounded-full pointer-events-none z-4 border-2 ${
                ci === 0 ? "border-zinc-950 dark:border-stone-100" : "border-zinc-950/50 dark:border-stone-100/50"
              }`}
            />
          );
        })}

        {/* Path source pulse ring */}
        {mode === "path" && pathA && pos[pathA] && !pathResult && (
          <div
            key={`path-source-${pathA}`}
            style={{ left: pos[pathA].x, top: pos[pathA].y }}
            className="absolute w-[76px] h-[76px] -ml-[38px] -mt-[38px] rounded-full border-2 border-zinc-950 dark:border-stone-100 pointer-events-none z-4 animate-[pulse-ring_2s_ease-in-out_infinite]"
          />
        )}

        {/* Schools — hover and timeline states are data-* attributes written directly (see LineageCanvas.css) */}
        {schools.map((school) => {
          const p = pos[school._id];
          if (!p) return null;
          const { isDimmed, isMarked } = getNodeVisual(school._id);
          const isBeingDragged = draggingNodeId === school._id;
          const left = layout.labelLeft.has(school._id);
          const r = dotRadius(school);
          const faces = school.philosophers.slice(0, MAX_FACES);
          const extra = school.philosophers.length - faces.length;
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
              <div
                data-lc-dot
                style={{ width: r * 2, height: r * 2, left: -r, top: -r }}
                className="absolute rounded-full bg-zinc-950 dark:bg-stone-200 group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-zinc-600 dark:group-focus-visible:outline-zinc-400"
              />
              <div
                ref={(el) => { if (el) labelElsRef.current.set(school._id, el); else labelElsRef.current.delete(school._id); }}
                style={left ? { right: r + LABEL_GAP, top: -12 } : { left: r + LABEL_GAP, top: -12 }}
                className={`absolute whitespace-nowrap pointer-events-none [text-shadow:0_0_6px_var(--color-stone-100),0_0_2px_var(--color-stone-100)] dark:[text-shadow:0_0_6px_var(--color-stone-900),0_0_2px_var(--color-stone-900)] ${left ? "text-right" : "text-left"}`}
              >
                <div data-lc-title className="font-serif italic text-[23px] leading-none tracking-[-0.01em] text-zinc-950/85 dark:text-stone-100/85">
                  {school.title}
                </div>
                {school.tagline && (
                  <div className="font-sans text-[10.5px] font-semibold tracking-[0.14em] uppercase mt-1.5 text-slate-400 dark:text-stone-500">
                    {school.tagline}
                  </div>
                )}
                {faces.length > 0 && (
                  <div className={`flex mt-2 ${left ? "justify-end" : ""}`}>
                    {faces.map((f) => (
                      <span key={f._id} title={f.name} className="relative w-[22px] h-[22px] -mr-1.5 rounded-full overflow-hidden grid place-items-center bg-zinc-800 dark:bg-stone-700 ring-2 ring-stone-100 dark:ring-stone-900 font-serif italic text-[11px] text-stone-50">
                        {f.avatarUrl
                          ? <Image src={f.avatarUrl} alt="" fill sizes="22px" className="object-cover grayscale" />
                          : f.name.charAt(0)}
                      </span>
                    ))}
                    {extra > 0 && (
                      <span className="relative w-[22px] h-[22px] rounded-full grid place-items-center bg-stone-200 dark:bg-stone-800 ring-2 ring-stone-100 dark:ring-stone-900 font-sans text-[9px] font-semibold text-zinc-700 dark:text-stone-300">
                        +{extra}
                      </span>
                    )}
                  </div>
                )}
              </div>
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
              {id === "path" && <Route size={14} strokeWidth={1.6} aria-hidden="true" />}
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
      </div>

      {/* Mode ribbon: path steps, or what to click next */}
      {(mode === "path" || (mode === "compare" && !compareA)) && (
        <div
          data-ui
          aria-live="polite"
          className="animate-fade-down absolute top-[100px] left-7 z-25 flex flex-wrap items-center gap-x-1.5 gap-y-1 max-w-[calc(100%-56px)] px-3.5 py-2.5 rounded-md border border-zinc-950/12 dark:border-stone-100/12 bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-[14px] shadow-[0_8px_28px_rgba(17,21,26,0.08)]"
        >
          {mode === "compare" ? (
            <>
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400 mr-2">Compare two</span>
              <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">Click two schools to compare them.</span>
            </>
          ) : pathNoRoute ? (
            <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">No connection found between those two schools. Click another start.</span>
          ) : pathResult ? (
            <>
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400 mr-2">
                Influence path · {pathResult.length - 1} {pathResult.length - 1 === 1 ? "step" : "steps"}
                {(() => {
                  const a = schoolMap.get(pathResult[0])?.startYear, b = schoolMap.get(pathResult[pathResult.length - 1])?.startYear;
                  return a != null && b != null ? ` · ${Math.abs(b - a).toLocaleString("en-US")} years` : "";
                })()}
              </span>
              {pathResult.map((id, i) => (
                <span key={id} className="inline-flex items-center gap-1.5">
                  {i > 0 && <span aria-hidden="true" className="text-zinc-400 dark:text-stone-500">→</span>}
                  <button
                    onClick={() => centerOnNode(id)}
                    className="touch-target font-serif italic text-[15px] text-zinc-950 dark:text-stone-100 px-1 rounded-xs cursor-pointer hover:bg-zinc-950/5 dark:hover:bg-stone-100/5"
                  >
                    {schoolMap.get(id)?.title}
                  </button>
                </span>
              ))}
            </>
          ) : (
            <>
              <span className="font-sans text-[10.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400 mr-2">Trace a path</span>
              <span className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">
                {pathA ? `From ${schoolMap.get(pathA)?.title} — now click where it should end.` : "Click the school where the path should start."}
              </span>
            </>
          )}
        </div>
      )}

      {/* Time ruler (replaces the hint bar and the Timeline button) */}
      <section
        data-ui
        aria-label="Timeline"
        className="absolute inset-x-0 bottom-0 h-[136px] z-20 overflow-hidden bg-stone-50/97 dark:bg-stone-900/97 border-t border-zinc-100 dark:border-zinc-800 cursor-default"
      >
        {eraSpans.map((e) => (
          <div
            key={e.id}
            title={e.label}
            style={{ left: atScreen(e.x), width: `calc(${e.w}px * var(--vz))` }}
            className="absolute top-0 h-10 pt-3.5 px-2.5 border-l border-stone-200 dark:border-stone-700 font-cinzel text-[10px] tracking-[0.12em] uppercase text-zinc-600 dark:text-stone-400 whitespace-nowrap overflow-hidden text-ellipsis"
          >
            {e.label}
          </div>
        ))}
        <div
          aria-hidden="true"
          style={{ left: atScreen(axisX0), width: `calc(${axisX1 - axisX0}px * var(--vz))` }}
          className="absolute top-[50px] h-px bg-linear-to-r from-stone-300 from-90% to-transparent dark:from-stone-600"
        />
        {ticks.map((y) => (
          <div key={y} aria-hidden="true" style={{ left: atScreen(xOfYear(y)) }} className="absolute top-11 -translate-x-1/2 flex flex-col items-center gap-2">
            <i className="w-px h-3 bg-stone-400 dark:bg-stone-600" />
            <span className="font-serif italic text-[12.5px] text-slate-500 dark:text-stone-400 whitespace-nowrap">{tickLabel(y)}</span>
          </div>
        ))}
        <input
          type="range"
          min={0}
          max={1000}
          step={1}
          value={Math.round(scale.toFrac(scrubYear) * 1000)}
          aria-label="Show schools up to year"
          aria-valuetext={showingAll ? "Today: every school" : formatHistoryYear(Math.round(scrubYear))}
          onChange={(e) => {
            const v = Number(e.target.value);
            const year = v >= 1000 ? CURRENT_YEAR : scale.fromFrac(v / 1000);
            setIsPlaying(false);
            scrubYearRef.current = year;
            applyTimelineToDOM(year);
            setScrubYear(year);
          }}
          style={{ left: atScreen(axisX0, -14), width: `calc(${axisX1 - axisX0}px * var(--vz) + 28px)` }}
          className="lc-range absolute top-9 h-7"
        />

        <div className="absolute left-5 bottom-3 flex items-center gap-3">
          <button
            onClick={togglePlay}
            aria-label={isPlaying ? "Pause history" : "Play history"}
            className="touch-target w-9 h-9 rounded-full grid place-items-center border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-stone-800 text-zinc-700 dark:text-stone-300 cursor-pointer transition-colors duration-150 hover:border-zinc-500 dark:hover:border-stone-500"
          >
            {isPlaying ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          </button>
          <div>
            <div className="font-sans text-[10.5px] tracking-[0.12em] uppercase text-slate-500 dark:text-stone-400">Play history</div>
            <div className="font-serif italic text-[15px] text-zinc-950 dark:text-stone-100">
              {showingAll
                ? "Showing every school up to today"
                : `${shownCount} of ${schools.length} schools by ${formatHistoryYear(Math.round(scrubYear))}`}
            </div>
          </div>
        </div>

        <div className="absolute right-5 bottom-3 flex items-center rounded-sm border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800">
          <button onClick={() => zoomBy(1 / 1.3)} aria-label="Zoom out" className="touch-target w-[34px] h-8 grid place-items-center text-zinc-600 dark:text-stone-300 cursor-pointer">
            <Minus size={14} aria-hidden="true" />
          </button>
          <button onClick={() => { userMovedRef.current = false; animateViewportTo(fitViewport(layout, dims)); }} aria-label="Fit everything on screen" className="touch-target h-8 px-1.5 min-w-11 font-sans text-[11px] tracking-[0.1em] text-slate-500 dark:text-stone-400 cursor-pointer">
            Fit
          </button>
          <button onClick={() => zoomBy(1.3)} aria-label="Zoom in" className="touch-target w-[34px] h-8 grid place-items-center text-zinc-600 dark:text-stone-300 cursor-pointer">
            <Plus size={14} aria-hidden="true" />
          </button>
        </div>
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
