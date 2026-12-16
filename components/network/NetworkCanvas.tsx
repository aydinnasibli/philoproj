"use client";

import "./NetworkCanvas.css";
import Image from "next/image";
import { useState, useRef, useEffect, useLayoutEffect, useCallback, useMemo, useSyncExternalStore } from "react";

import type { LineageNode, InfluenceLink, MapPath, SchoolWithPhilosophers } from "@/lib/types";
import PhilosopherPanel from "@/components/network/PhilosopherPanel";
import PathPanel from "@/components/network/PathPanel";
import TodayCard from "@/components/network/TodayCard";
import { useThinkerOfDay } from "@/lib/thinker-of-day";
import { getPathProgress } from "@/app/progress/actions";
import { HERO_CHANGE_EVENT, HERO_START_EVENT, takeStart } from "@/lib/hero-events";
import { shortName } from "@/lib/thinker-names";

/* The home map: thinkers laid out
 * oldest to newest, the hover and selection focus, the thinker panel, and a camera that slides the chosen
 * thinker clear of the panel. Pan, zoom and node dragging come on top. Hover and selection are written
 * straight to data-* attributes (styled in NetworkCanvas.css), so they never re-render the map.
 * Two extras sit on top: the thinker of the day (a card and a ring), and a guided path drawn across the map
 * (/?path=<slug>, from a path page's "View on the map"). */

type Props    = { nodes: LineageNode[]; schools: SchoolWithPhilosophers[]; paths?: MapPath[]; viewedIds?: string[] };
type Kind     = "lineage" | "influence";
type Edge     = { key: string; from: LineageNode; to: LineageNode; strength: number; kind: Kind };
type Pos      = { x: number; y: number };
type Viewport = { zoom: number; panX: number; panY: number };
type Size     = 38 | 46 | 54;

/** Line weight per link strength. */
const STRENGTH: Record<InfluenceLink["strength"], number> = { strong: 1, medium: 0.66, weak: 0.4 };

/** One line per pair of thinkers; teaching wins over influence. */
function buildEdges(nodes: LineageNode[]): Edge[] {
  const byId = new Map(nodes.map((n) => [n._id, n]));
  const seen = new Set<string>();
  const edges: Edge[] = [];
  const add = (from: LineageNode | undefined, to: LineageNode | undefined, strength: InfluenceLink["strength"], kind: Kind) => {
    if (!from || !to || from === to) return;
    const pair = from._id < to._id ? `${from._id}|${to._id}` : `${to._id}|${from._id}`;
    if (seen.has(pair)) return;
    seen.add(pair);
    edges.push({ key: `${from._id}>${to._id}`, from, to, strength: STRENGTH[strength] ?? 0.66, kind });
  };
  for (const n of nodes) for (const s of n.students) add(n, byId.get(s.id), s.strength, "lineage");
  for (const n of nodes) for (const m of n.mentors) add(byId.get(m.id), n, m.strength, "lineage");
  // Youngest first, so a mutual influence (Sartre ↔ de Beauvoir) is drawn from the older thinker.
  const youngestFirst = [...nodes].sort((a, b) => b.birthYear - a.birthYear);
  for (const n of youngestFirst) for (const l of n.influences) add(byId.get(l.id), n, l.strength, "influence");
  return edges;
}

/** Portrait size from teaching links on the map: 54 with two or more, 46 with one, else 38. */
function buildSizes(edges: Edge[]): Map<string, Size> {
  const degree = new Map<string, number>();
  for (const e of edges) {
    if (e.kind !== "lineage") continue;
    for (const id of [e.from._id, e.to._id]) degree.set(id, (degree.get(id) ?? 0) + 1);
  }
  return new Map([...degree].map(([id, d]) => [id, d >= 2 ? 54 : 46]));
}

/** Today's stagger (db/seed), with thinkers spread evenly by birth order: in % of the map. */
const NET_Y = [30, 58, 78, 44, 66, 20, 52, 84, 36, 70];
/** Least room between neighbours in birth order, in px: with ten rows, names in a row stay ~180px apart. */
const MIN_STEP_PX = 18;
/**
 * Thinkers spread by birth order across the map's width (6–94%). When that would put neighbours closer
 * than MIN_STEP_PX, the map grows wider than the screen (x past 100%) and is panned to the right.
 */
function layoutByBirth(ordered: LineageNode[], mapW: number): Record<string, Pos> {
  const steps = Math.max(ordered.length - 1, 1);
  const width = Math.max(88, (MIN_STEP_PX * steps * 100) / Math.max(mapW, 1));
  return Object.fromEntries(ordered.map((n, i) => [n._id, { x: 6 + (i * width) / steps, y: NET_Y[i % NET_Y.length] * 0.92 + 1 }]));
}

function edgePath(kind: Kind, a: Pos, b: Pos, w: number, h: number): string {
  const k = kind === "influence" ? 0.22 : 0.12;
  const x1 = (a.x / 100) * w, y1 = (a.y / 100) * h, x2 = (b.x / 100) * w, y2 = (b.y / 100) * h;
  const mx = (x1 + x2) / 2 + (y1 - y2) * k, my = (y1 + y2) / 2 + (x2 - x1) * k;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Line style while a thinker is hovered or selected. */
const ACTIVE_EDGE: Record<Kind, { opacity: string; width: string }> = {
  lineage:   { opacity: "0.9", width: "1.6" },
  influence: { opacity: "0.6", width: "1.3" },
};
function paintEdge(el: SVGPathElement | undefined, kind: Kind | null) {
  if (!el) return;
  el.style.opacity = kind ? ACTIVE_EDGE[kind].opacity : "";
  el.style.strokeWidth = kind ? ACTIVE_EDGE[kind].width : "";
}

// Full class strings, so Tailwind's scanner sees them.
const PORTRAIT_CLS: Record<Size, string> = {
  54: "w-[54px] h-[54px] -top-[27px] -left-[27px]",
  46: "w-[46px] h-[46px] -top-[23px] -left-[23px]",
  38: "w-[38px] h-[38px] -top-[19px] -left-[19px]",
};
const LABEL_TOP_CLS: Record<Size, string> = { 54: "top-[35px]", 46: "top-[31px]", 38: "top-[27px]" };
/** Thinker of the day: a ring 7px outside the portrait, and its "Today" tag above it. */
const TODAY_RING_CLS: Record<Size, string> = {
  54: "w-[68px] h-[68px] -top-[34px] -left-[34px]",
  46: "w-[60px] h-[60px] -top-[30px] -left-[30px]",
  38: "w-[52px] h-[52px] -top-[26px] -left-[26px]",
};
const TODAY_TAG_CLS: Record<Size, string> = { 54: "-top-[62px]", 46: "-top-[58px]", 38: "-top-[54px]" };
/** A guided path's step number, on the portrait's top right. */
const STEP_BADGE_CLS: Record<Size, string> = {
  54: "left-[17px] -top-[37px]",
  46: "left-[13px] -top-[33px]",
  38: "left-[9px] -top-[29px]",
};
const INITIAL_CLS: Record<Size, string> = { 54: "text-[22px]", 46: "text-[19px]", 38: "text-[16px]" };

/** "428 – 348 BC", "354 BC – AD 430", "1724 – 1804": the map's year style. */
function mapYears(b: number, d: number): string {
  if (!b && !d) return "";
  if (b < 0 && d < 0) return `${-b} – ${-d} BC`;
  if (b < 0) return `${-b} BC – AD ${d}`;
  return `${b} – ${d}`;
}
const fullYear = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;

/** Width of the thinker panel on the right (PhilosopherPanel on desktop: min(400px, 40vw)). */
const panelWidth = (viewportW: number) => Math.min(400, viewportW * 0.4);
/** Height of the tips bar along the bottom (desktop) until it is measured. The panel, the hover card and
 * the camera stay above it. */
const BAR_H = 68;

const CAMERA_MS = 1100;
const CAMERA_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const MIN_ZOOM = 0.2;
const MAX_ZOOM = 4;
const SEARCH_ZOOM = 1.3;
const DRAG_PX = 5;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const viewportTransform = (v: Viewport) => `translate(${v.panX}px, ${v.panY}px) scale(${v.zoom})`;
const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The title screen is up and not on its way out: the map's own chrome waits for it. */
const heroIsUp = () => document.querySelector("[data-hero-overlay]:not([data-hero-leaving])") !== null;
const heroIsUpOnServer = () => true;
function subscribeHero(onChange: () => void) {
  window.addEventListener(HERO_CHANGE_EVENT, onChange);
  return () => window.removeEventListener(HERO_CHANGE_EVENT, onChange);
}

/** Tiny external store for the hovered thinker, so hovering re-renders only the hover card. */
function createHoverStore() {
  let value: LineageNode | null = null;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: LineageNode | null) => {
      if (next === value) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; },
  };
}
type HoverStore = ReturnType<typeof createHoverStore>;

function HoverCard({ store, selectedId, bottom }: { store: HoverStore; selectedId: string | null; bottom: number }) {
  const n = useSyncExternalStore(store.subscribe, store.get, store.get);
  // The selected thinker is already described in the panel.
  if (!n || n._id === selectedId) return null;
  return (
    <div
      key={n._id}
      style={{ bottom }}
      className="animate-[rise_0.25s_cubic-bezier(0.22,1,0.36,1)] leading-[normal] absolute left-4 right-4 md:left-auto md:right-4 md:w-[300px] bg-stone-50/98 dark:bg-stone-900/98 rounded-md px-5 py-4 shadow-[0_4px_6px_rgba(26,28,25,0.05),0_16px_48px_rgba(26,28,25,0.16)] border border-zinc-700/18 dark:border-zinc-500/18 pointer-events-none z-50"
    >
      {n.coreBranch && (
        <span className="inline-block font-sans text-[10px] leading-[normal] font-semibold tracking-[0.14em] uppercase text-zinc-700 dark:text-zinc-300 bg-zinc-700/7 dark:bg-zinc-400/8 border border-zinc-700/16 dark:border-zinc-400/18 px-[7px] py-0.5 rounded-xs">
          {n.coreBranch}
        </span>
      )}
      <h4 className="mt-[9px] mb-1.5 font-serif text-[19px] font-medium leading-[1.15] text-zinc-950 dark:text-stone-100">{n.name}</h4>
      {n.hookQuote && (
        <q className="block font-serif italic text-[15px] leading-[1.4] text-zinc-900 dark:text-stone-100">{n.hookQuote}</q>
      )}
      {n.shortSummary && (
        <p className="mt-2 mb-0 font-sans text-[12.5px] leading-[1.55] text-zinc-700 dark:text-stone-300">{n.shortSummary}</p>
      )}
      <div className="mt-2.5 font-sans text-[11px] leading-[normal] tracking-[0.1em] text-zinc-600 dark:text-stone-400">
        {fullYear(n.birthYear)} — {fullYear(n.deathYear)}
      </div>
    </div>
  );
}

/** "Start here" beside the first thinker after a plain "Enter": names the chain they began. */
function StartHere({ node, nodeMap }: { node: LineageNode; nodeMap: Map<string, LineageNode> }) {
  const student = node.students.map((s) => nodeMap.get(s.id)).find(Boolean);
  const grand = student?.students.map((s) => nodeMap.get(s.id)).find(Boolean);
  const name = shortName(node);
  const chain = student
    ? `${name} taught ${shortName(student)}${grand ? `, who taught ${shortName(grand)}` : ""}.`
    : `${name} is one of the oldest thinkers on the map.`;
  return (
    <div
      role="note"
      style={{ left: 40, top: -30 }}
      className="absolute w-max max-w-[230px] px-3.5 py-3 rounded-[4px] bg-zinc-900 text-stone-50 shadow-[0_10px_30px_rgba(9,9,11,0.25)] pointer-events-none animate-[rise_0.5s_cubic-bezier(0.22,1,0.36,1)_both] before:content-[''] before:absolute before:-left-1.5 before:top-[22px] before:w-3 before:h-3 before:bg-zinc-900 before:rotate-45"
    >
      <b className="block font-serif italic font-medium text-[19px] leading-[normal]">Start here</b>
      <span className="block mt-1 font-sans text-[13px] leading-[1.45] text-stone-200">
        {chain} {node.slug === "socrates" ? "Click him to begin." : "Click to begin."}
      </span>
    </div>
  );
}

export default function NetworkCanvas({ nodes, schools, paths = [], viewedIds = [] }: Props) {
  const [hoverStore] = useState(createHoverStore);
  const [imgErrors, setImgErrors] = useState<Set<string>>(() => new Set());
  const [dims, setDims] = useState({ w: 1440, h: 900 });
  const dimsRef = useRef({ w: 1440, h: 900 });

  // Oldest first: the order thinkers are laid out, draws them (later ones on top) and tabs through them.
  const ordered = useMemo(() => [...nodes].sort((a, b) => a.birthYear - b.birthYear), [nodes]);
  // The map's width here matches the container measured below (right of the sidebar from 768px up).
  const [nodePos, setNodePos] = useState<Record<string, Pos>>(() =>
    layoutByBirth(ordered, window.innerWidth - (window.innerWidth >= 768 ? 80 : 0)),
  );
  // Read once on mount (this component is ssr:false).
  const [isTouch] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  const [selectedId, setSelectedId]   = useState<string | null>(null);
  const [searchOpen, setSearchOpen]   = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // "Start here" note on the first thinker after a plain "Enter"; gone at the first selection.
  const [startHereId, setStartHereId] = useState<string | null>(null);
  // Thinkers opened this visit, so the panel's "Next from…" suggests somewhere new.
  const [trail, setTrail]             = useState<string[]>([]);
  // A guided path drawn on the map: /?path=<slug>. Read once on mount (this component is ssr:false).
  const [pathSlug, setPathSlug] = useState<string | null>(() => new URLSearchParams(window.location.search).get("path"));
  // Steps the signed-in reader has finished on that path (indexes).
  const [doneSteps, setDoneSteps] = useState<Set<number>>(() => new Set());
  // The map's title, tips bar and notes fade in once the title screen starts to leave.
  const entered = !useSyncExternalStore(subscribeHero, heroIsUp, heroIsUpOnServer);

  const searchRef     = useRef<HTMLInputElement>(null);
  const searchOpenRef = useRef(false);
  const barRef        = useRef<HTMLDivElement>(null);
  const barHRef       = useRef(BAR_H);
  const [barH, setBarH] = useState(BAR_H);

  // Hover and selection live in refs and data-* attributes: no React render on hover.
  const hoveredIdRef     = useRef<string | null>(null);
  const hoverActiveRef   = useRef(false);
  const hoverConnRef     = useRef<string[]>([]);
  const hoverEdgesRef    = useRef<string[]>([]);
  const selIdRef         = useRef<string | null>(null);
  const selConnRef       = useRef<string[]>([]);
  const selEdgesRef      = useRef<string[]>([]);

  const containerRef   = useRef<HTMLDivElement>(null);
  const canvasLayerRef = useRef<HTMLDivElement>(null);
  const nodeElsRef     = useRef<Map<string, HTMLDivElement>>(new Map());
  const pathElsRef     = useRef<Map<string, SVGPathElement>>(new Map());
  const nodePosRef     = useRef<Record<string, Pos>>(nodePos);

  // The viewport is imperative: pan and zoom never re-render. commitViewport is its single write path.
  // On touch the map opens zoomed out, with the canvas midpoint at the screen centre.
  const [initialViewport] = useState<Viewport>(() => {
    const zoom = isTouch ? 0.72 : 1;
    if (!isTouch || typeof window === "undefined") return { zoom, panX: 0, panY: 0 };
    const canvasW = window.innerWidth - (window.innerWidth >= 768 ? 80 : 0); // right of the sidebar
    return { zoom, panX: (canvasW * (1 - zoom)) / 2, panY: (window.innerHeight * (1 - zoom)) / 2 };
  });
  const viewportRef     = useRef<Viewport>(initialViewport);
  const zoomDisplayRef  = useRef<HTMLSpanElement>(null);
  const cameraTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const willChangeRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  // How far the camera slid sideways to keep the chosen thinker clear of the panel; undone when it closes.
  const shiftRef        = useRef(0);
  const zoomAnimRef     = useRef<{ target: number; x: number; y: number; raf: number } | null>(null);

  const activePointers = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef       = useRef<{ dist: number } | null>(null);
  const panRef         = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const nodeDragRef    = useRef<{ id: string; startMx: number; startMy: number; startDx: number; startDy: number } | null>(null);
  const didDragRef     = useRef(false);

  // Latest-function refs: the node handlers are created once and always call the current version.
  const applyHoverRef = useRef<(id: string | null) => void>(() => {});
  const selectRef     = useRef<(id: string | null) => void>(() => {});
  const focusNodeRef  = useRef<(id: string) => void>(() => {});

  const viewedSet = useMemo(() => new Set(viewedIds), [viewedIds]);
  const edges     = useMemo(() => buildEdges(nodes), [nodes]);
  const edgeByKey = useMemo(() => new Map(edges.map((e) => [e.key, e])), [edges]);
  const sizes     = useMemo(() => buildSizes(edges), [edges]);
  const nodeMap   = useMemo(() => new Map(nodes.map((n) => [n._id, n])), [nodes]);
  const adjacency = useMemo(() => {
    const adj = new Map<string, Edge[]>();
    for (const e of edges) for (const id of [e.from._id, e.to._id]) adj.set(id, [...(adj.get(id) ?? []), e]);
    return adj;
  }, [edges]);

  // ---------- guided path and thinker of the day ----------
  const activePath = useMemo(() => (pathSlug ? paths.find((p) => p.slug === pathSlug) ?? null : null), [paths, pathSlug]);
  /** The map's thinkers for each step (a school step: its members on the map; a reading: none), the step
   *  number shown on each thinker (their first step), and the thinkers the path line runs through. */
  const pathInfo = useMemo(() => {
    if (!activePath) return null;
    const schoolMembers = new Map(schools.map((s) => [s._id, s.philosophers.map((m) => m._id)]));
    const stepNodes = activePath.steps.map((step) => {
      if (step.type === "philosopher") return step.philosopherId && nodeMap.has(step.philosopherId) ? [step.philosopherId] : [];
      if (step.type === "school") return (step.schoolId ? schoolMembers.get(step.schoolId) ?? [] : []).filter((id) => nodeMap.has(id));
      return [];
    });
    const stepOf = new Map<string, number>();
    stepNodes.forEach((ids, i) => ids.forEach((id) => { if (!stepOf.has(id)) stepOf.set(id, i); }));
    const line = activePath.steps
      .flatMap((step, i) => (step.type === "philosopher" ? stepNodes[i] : []))
      .filter((id, i, all) => i === 0 || all[i - 1] !== id);
    return { stepNodes, stepOf, line, all: [...stepOf.keys()] };
  }, [activePath, schools, nodeMap]);
  const pathActiveRef = useRef(false);
  useEffect(() => { pathActiveRef.current = !!activePath; }, [activePath]);
  // The first step not yet done: its number is filled on the map, like finished ones.
  const currentStep = activePath ? activePath.steps.findIndex((_, i) => !doneSteps.has(i)) : -1;

  const today = useThinkerOfDay(nodes);
  // Off while a path is drawn: the map is about the path then.
  const todayId = today.node && !activePath ? today.node._id : null;

  useEffect(() => { nodePosRef.current = nodePos; }, [nodePos]);
  useEffect(() => { searchOpenRef.current = searchOpen; }, [searchOpen]);

  // Positions go to CSS variables before paint (no per-node style props, no jump on load).
  useLayoutEffect(() => {
    for (const [id, el] of nodeElsRef.current) {
      const p = nodePos[id];
      if (!p) continue;
      el.style.setProperty("--nx", `${p.x}%`);
      el.style.setProperty("--ny", `${p.y}%`);
    }
  }, [nodePos]);

  // Measured before paint, so lines aren't first drawn for the 1440×900 default.
  useLayoutEffect(() => {
    const update = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      dimsRef.current = { w: rect.width, h: rect.height };
      setDims({ w: rect.width, h: rect.height });
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // The tips bar wraps on narrow screens; everything that sits above it follows its real height.
  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const update = () => { barHRef.current = el.offsetHeight; setBarH(el.offsetHeight); };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ---------- camera ----------
  const commitViewport = useCallback((v: Viewport) => {
    viewportRef.current = v;
    if (canvasLayerRef.current) canvasLayerRef.current.style.transform = viewportTransform(v);
    if (zoomDisplayRef.current) zoomDisplayRef.current.textContent = `${Math.round(v.zoom * 100)}%`;
  }, []);

  useEffect(() => {
    if (zoomDisplayRef.current) zoomDisplayRef.current.textContent = `${Math.round(viewportRef.current.zoom * 100)}%`;
  }, []);

  // A compositor layer only while the user pans or zooms; dropped when idle so the map re-renders sharp.
  const activateWillChange = useCallback(() => {
    const el = canvasLayerRef.current;
    if (!el) return;
    el.style.willChange = "transform";
    if (willChangeRef.current) clearTimeout(willChangeRef.current);
    willChangeRef.current = setTimeout(() => {
      if (canvasLayerRef.current) canvasLayerRef.current.style.willChange = "auto";
      willChangeRef.current = null;
    }, 300);
  }, []);

  // The camera move: 1.1s on its ease. A new move picks up from wherever the last one is.
  const animateViewportTo = useCallback((target: Viewport) => {
    const el = canvasLayerRef.current;
    if (!el) return;
    if (reduceMotion()) { el.style.transition = ""; commitViewport(target); return; }
    el.style.transition = `transform ${CAMERA_MS}ms ${CAMERA_EASE}`;
    commitViewport(target);
    if (cameraTimerRef.current) clearTimeout(cameraTimerRef.current);
    cameraTimerRef.current = setTimeout(() => {
      cameraTimerRef.current = null;
      if (canvasLayerRef.current) canvasLayerRef.current.style.transition = "";
    }, CAMERA_MS + 50);
  }, [commitViewport]);

  // The user grabs or zooms mid-move: the camera stops where it is (no jump to the move's end).
  const stopCameraAnimation = useCallback(() => {
    if (!cameraTimerRef.current) return;
    clearTimeout(cameraTimerRef.current);
    cameraTimerRef.current = null;
    const el = canvasLayerRef.current;
    if (!el) return;
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    el.style.transition = "";
    commitViewport({ zoom: m.a, panX: m.e, panY: m.f });
  }, [commitViewport]);

  useEffect(() => () => {
    if (cameraTimerRef.current) clearTimeout(cameraTimerRef.current);
    if (willChangeRef.current) clearTimeout(willChangeRef.current);
  }, []);

  /** Height of the map left free above the tips bar. */
  const freeHeight = useCallback(() => dimsRef.current.h - (isTouch ? 0 : barHRef.current), [isTouch]);

  // A thinker who would sit under the panel slides to the middle of the space left of it;
  // anyone else stays put (and a slide from the last choice is undone). Closing slides back. A thinker out of
  // sight after panning or zooming is brought to the middle of the free space.
  const moveCameraFor = useCallback((id: string | null) => {
    const v = viewportRef.current;
    const baseX = v.panX - shiftRef.current;
    if (!id) {
      if (shiftRef.current) { shiftRef.current = 0; animateViewportTo({ ...v, panX: baseX }); }
      return;
    }
    const pos = nodePosRef.current[id];
    if (!pos) return;
    const { w, h } = dimsRef.current;
    const pw = panelWidth(window.innerWidth);
    const freeH = freeHeight();
    const nx = (pos.x / 100) * w * v.zoom;
    const ny = (pos.y / 100) * h * v.zoom;
    const x = nx + baseX;
    const y = ny + v.panY;
    if (x < 30 || y < 30 || y > freeH - 30) {
      shiftRef.current = 0;
      animateViewportTo({ zoom: v.zoom, panX: (w - pw) / 2 - nx, panY: freeH / 2 - ny });
      return;
    }
    const shift = x > w - pw - 90 ? (w - pw) / 2 - x : 0;
    if (shift === shiftRef.current) return;
    shiftRef.current = shift;
    animateViewportTo({ zoom: v.zoom, panX: baseX + shift, panY: v.panY });
  }, [animateViewportTo, freeHeight]);

  // Keyboard focus and search: pan a thinker into view only if it's out of sight.
  const revealNode = useCallback((id: string) => {
    const pos = nodePosRef.current[id];
    if (!pos) return;
    const v = viewportRef.current;
    const { w, h } = dimsRef.current;
    const freeW = w - (selIdRef.current || pathActiveRef.current ? panelWidth(window.innerWidth) : 0);
    const freeH = freeHeight();
    const nx = (pos.x / 100) * w * v.zoom;
    const ny = (pos.y / 100) * h * v.zoom;
    const x = nx + v.panX;
    const y = ny + v.panY;
    if (x >= 60 && x <= freeW - 60 && y >= 60 && y <= freeH - 60) return;
    shiftRef.current = 0;
    animateViewportTo({ zoom: v.zoom, panX: freeW / 2 - nx, panY: freeH / 2 - ny });
  }, [animateViewportTo, freeHeight]);

  // Search: zoom in to at least 1.3x and bring the match to the middle of the free space.
  const centerOnNode = useCallback((id: string) => {
    const pos = nodePosRef.current[id];
    if (!pos) return;
    const v = viewportRef.current;
    const { w, h } = dimsRef.current;
    const zoom = Math.max(v.zoom, SEARCH_ZOOM);
    const freeW = w - (selIdRef.current || pathActiveRef.current ? panelWidth(window.innerWidth) : 0);
    const nx = (pos.x / 100) * w * zoom;
    const ny = (pos.y / 100) * h * zoom;
    shiftRef.current = 0;
    animateViewportTo({ zoom, panX: freeW / 2 - nx, panY: freeHeight() / 2 - ny });
  }, [animateViewportTo, freeHeight]);

  // A guided path: fit these thinkers into the space left of the path panel (never closer than 100%).
  // One thinker keeps the current zoom and is brought to the middle.
  const fitNodes = useCallback((ids: string[], animate: boolean) => {
    const pts = ids.flatMap((id) => (nodePosRef.current[id] ? [nodePosRef.current[id]] : []));
    if (pts.length === 0) return;
    const { w, h } = dimsRef.current;
    const freeW = w - panelWidth(window.innerWidth);
    const freeH = freeHeight();
    const xs = pts.map((p) => (p.x / 100) * w);
    const ys = pts.map((p) => (p.y / 100) * h);
    const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    // Room for names under the portraits and the path chip at the top.
    const zoom = pts.length === 1
      ? viewportRef.current.zoom
      : clamp(Math.min(1, (freeW - 200) / Math.max(maxX - minX, 1), (freeH - 240) / Math.max(maxY - minY, 1)), MIN_ZOOM, MAX_ZOOM);
    const target = { zoom, panX: freeW / 2 - ((minX + maxX) / 2) * zoom, panY: freeH / 2 + 20 - ((minY + maxY) / 2) * zoom };
    shiftRef.current = 0;
    if (animate) animateViewportTo(target);
    else commitViewport(target);
  }, [animateViewportTo, commitViewport, freeHeight]);

  // Arriving on a path: the camera frames it, a frame after mount (the map has measured itself by then).
  useEffect(() => {
    if (!pathInfo) return;
    const raf = requestAnimationFrame(() => fitNodes(pathInfo.all, false));
    return () => cancelAnimationFrame(raf);
    // Only on arrival: dragging a thinker on the path must not re-frame the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePath]);

  // Signed-in readers see which steps they've finished (anonymous visitors get an empty list).
  useEffect(() => {
    if (!activePath) return;
    let live = true;
    getPathProgress(activePath.slug)
      .then((r) => { if (live) setDoneSteps(new Set(r.completedSteps)); })
      .catch(() => {});
    return () => { live = false; };
  }, [activePath]);

  const showStep = useCallback((i: number) => {
    const ids = pathInfo?.stepNodes[i] ?? [];
    if (ids.length > 0) fitNodes(ids, true);
  }, [pathInfo, fitNodes]);

  // Leaving the path takes the camera back to the whole map and ?path= out of the address.
  const exitPath = useCallback(() => {
    setPathSlug(null);
    shiftRef.current = 0;
    animateViewportTo(initialViewport);
    setDoneSteps(new Set());
    const url = new URL(window.location.href);
    url.searchParams.delete("path");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [animateViewportTo, initialViewport]);

  // Wheel zoom (and trackpad pinch, which arrives as ctrl + wheel), eased toward its target a frame at a time.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const step = () => {
      const a = zoomAnimRef.current;
      if (!a) return;
      const v = viewportRef.current;
      let zoom = v.zoom + (a.target - v.zoom) * 0.35;
      const done = Math.abs(a.target - zoom) < 0.0005;
      if (done) zoom = a.target;
      const r = zoom / v.zoom;
      commitViewport({ zoom, panX: a.x * (1 - r) + v.panX * r, panY: a.y * (1 - r) + v.panY * r });
      if (done) zoomAnimRef.current = null;
      else a.raf = requestAnimationFrame(step);
    };
    const onWheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-panel]")) return;
      e.preventDefault();
      stopCameraAnimation();
      shiftRef.current = 0;
      activateWillChange();
      const rect = el.getBoundingClientRect();
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * rect.height : e.deltaY;
      const from = zoomAnimRef.current?.target ?? viewportRef.current.zoom;
      const target = clamp(from * Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.001)), MIN_ZOOM, MAX_ZOOM);
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (zoomAnimRef.current) Object.assign(zoomAnimRef.current, { target, x, y });
      else zoomAnimRef.current = { target, x, y, raf: requestAnimationFrame(step) };
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (zoomAnimRef.current) cancelAnimationFrame(zoomAnimRef.current.raf);
      zoomAnimRef.current = null;
    };
  }, [commitViewport, activateWillChange, stopCameraAnimation]);

  // ---------- hover and selection ----------
  // Hovering lights the hovered thinker's lines and neighbours. While someone is selected, the selection's
  // lines step back until the pointer leaves, and the selected thinker stays in full.
  const applyHover = useCallback((id: string | null) => {
    const layer = canvasLayerRef.current;
    if (!layer) return;
    const prevId = hoveredIdRef.current;
    if (prevId) {
      const prevEl = nodeElsRef.current.get(prevId);
      if (prevEl) { prevEl.removeAttribute("data-hovered"); prevEl.style.zIndex = ""; }
      for (const c of hoverConnRef.current) nodeElsRef.current.get(c)?.removeAttribute("data-connected");
      for (const k of hoverEdgesRef.current) paintEdge(pathElsRef.current.get(k), null);
      hoverConnRef.current = [];
      hoverEdgesRef.current = [];
    }
    hoveredIdRef.current = id;
    hoverActiveRef.current = !!id;
    if (!id) {
      layer.removeAttribute("data-has-hover");
      for (const k of selEdgesRef.current) paintEdge(pathElsRef.current.get(k), edgeByKey.get(k)?.kind ?? null);
      hoverStore.set(null);
      return;
    }
    layer.setAttribute("data-has-hover", "");
    for (const k of selEdgesRef.current) paintEdge(pathElsRef.current.get(k), null);
    const el = nodeElsRef.current.get(id);
    if (el) { el.setAttribute("data-hovered", ""); el.style.zIndex = "100"; }
    for (const e of adjacency.get(id) ?? []) {
      const other = e.from._id === id ? e.to._id : e.from._id;
      nodeElsRef.current.get(other)?.setAttribute("data-connected", "");
      hoverConnRef.current.push(other);
      paintEdge(pathElsRef.current.get(e.key), e.kind);
      hoverEdgesRef.current.push(e.key);
    }
    hoverStore.set(nodeMap.get(id) ?? null);
  }, [adjacency, edgeByKey, nodeMap, hoverStore]);
  useEffect(() => { applyHoverRef.current = applyHover; }, [applyHover]);

  // After the panel closes under the pointer, that thinker keeps its hover look, without the fade, until
  // the pointer leaves it.
  const softHover = useCallback((id: string) => {
    applyHover(null);
    const el = nodeElsRef.current.get(id);
    if (!el) return;
    el.setAttribute("data-hovered", "");
    el.style.zIndex = "100";
    hoveredIdRef.current = id;
  }, [applyHover]);

  const applySelection = useCallback((id: string | null) => {
    const layer = canvasLayerRef.current;
    if (!layer) return;
    const prevEl = selIdRef.current ? nodeElsRef.current.get(selIdRef.current) : undefined;
    if (prevEl) { prevEl.removeAttribute("data-selected"); prevEl.setAttribute("aria-pressed", "false"); }
    for (const c of selConnRef.current) nodeElsRef.current.get(c)?.removeAttribute("data-sel-connected");
    for (const k of selEdgesRef.current) paintEdge(pathElsRef.current.get(k), null);
    selConnRef.current = [];
    selEdgesRef.current = [];
    selIdRef.current = id;
    if (id) {
      layer.setAttribute("data-has-selection", "");
      const el = nodeElsRef.current.get(id);
      if (el) { el.setAttribute("data-selected", ""); el.setAttribute("aria-pressed", "true"); }
      for (const e of adjacency.get(id) ?? []) {
        const other = e.from._id === id ? e.to._id : e.from._id;
        nodeElsRef.current.get(other)?.setAttribute("data-sel-connected", "");
        selConnRef.current.push(other);
        selEdgesRef.current.push(e.key);
        if (!hoverActiveRef.current) paintEdge(pathElsRef.current.get(e.key), e.kind);
      }
    } else {
      layer.removeAttribute("data-has-selection");
    }
    // A hover in progress keeps its own lines (some may have been shared with the old selection).
    if (hoverActiveRef.current) for (const k of hoverEdgesRef.current) paintEdge(pathElsRef.current.get(k), edgeByKey.get(k)?.kind ?? null);
  }, [adjacency, edgeByKey]);

  /** select(): open (or close, with null) a thinker, light it, and move the camera if needed. */
  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    setStartHereId(null);
    if (id) setTrail((t) => (t.at(-1) === id ? t : [...t.filter((x) => x !== id), id]));
    applySelection(id);
    const hovered = hoveredIdRef.current;
    if (!id && hovered && nodeElsRef.current.get(hovered)?.matches(":hover")) softHover(hovered);
    else applyHover(null);
    moveCameraFor(id);
  }, [applySelection, applyHover, softHover, moveCameraFor]);
  useEffect(() => { selectRef.current = select; }, [select]);

  const closePanel = useCallback(() => select(null), [select]);

  // Next keeps this page alive but hidden after you leave it, and re-runs effects when it's shown again,
  // so the mount-time read of ?path= isn't enough: read it again here. Without this, "View on the map" on
  // a path page does nothing if the map was opened earlier in the visit.
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const slug = new URLSearchParams(window.location.search).get("path");
      if (slug) {
        if (selIdRef.current) selectRef.current(null);
        setPathSlug(slug);
      } else if (pathActiveRef.current) {
        exitPath();
      }
    });
    return () => cancelAnimationFrame(raf);
    // Only when the page is shown: exitPath changes identity with the viewport, and re-running then would end the path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusNode = useCallback((id: string) => { applyHover(id); revealNode(id); }, [applyHover, revealNode]);
  useEffect(() => { focusNodeRef.current = focusNode; }, [focusNode]);

  // ---------- pointer: pan, pinch, node drag ----------
  // Search waits for a pause in typing; searchOrigin is the view to go back to when the box is emptied.
  const searchTimerRef  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchOriginRef = useRef<Viewport | null>(null);
  const prevSearchRef   = useRef("");
  const closeSearch = useCallback(() => {
    if (searchTimerRef.current) { clearTimeout(searchTimerRef.current); searchTimerRef.current = null; }
    // Closing without opening a thinker (ESC, the close button, a tap outside) puts the camera back too.
    const origin = searchOriginRef.current;
    searchOriginRef.current = null;
    if (origin) { applyHover(null); shiftRef.current = 0; animateViewportTo(origin); }
    prevSearchRef.current = "";
    setSearchOpen(false);
    setSearchQuery("");
  }, [applyHover, animateViewportTo]);
  useEffect(() => () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-search]")) return;
    // Touch screens have no ESC key: tapping outside the search box closes it.
    if (isTouch && searchOpenRef.current) closeSearch();
    if (target.closest("a, button, [data-panel], [data-bar]")) return;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 2) {
      const pts = [...activePointers.current.values()];
      pinchRef.current = { dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) };
      nodeDragRef.current = null;
      panRef.current = null;
      return;
    }

    didDragRef.current = false;
    const nodeEl = !isTouch ? (target.closest("[data-nodeid]") as HTMLElement | null) : null;
    if (nodeEl) {
      const id = nodeEl.dataset.nodeid!;
      const pos = nodePosRef.current[id] ?? { x: 0, y: 0 };
      nodeDragRef.current = { id, startMx: e.clientX, startMy: e.clientY, startDx: pos.x, startDy: pos.y };
    } else {
      const v = viewportRef.current;
      panRef.current = { x: e.clientX, y: e.clientY, panX: v.panX, panY: v.panY };
    }
  }, [isTouch, closeSearch]);

  // A press becomes a drag past a few pixels. Only then is the pointer captured, so a plain click keeps
  // its hover and lands on the thinker it was meant for.
  const startDrag = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    didDragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.setAttribute("data-dragging", "");
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointers.current.has(e.pointerId)) return;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 2 && pinchRef.current) {
      const pts = [...activePointers.current.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      stopCameraAnimation();
      shiftRef.current = 0;
      activateWillChange();
      const mx = (pts[0].x + pts[1].x) / 2 - rect.left;
      const my = (pts[0].y + pts[1].y) / 2 - rect.top;
      const v = viewportRef.current;
      const zoom = clamp(v.zoom * (dist / pinchRef.current.dist), MIN_ZOOM, MAX_ZOOM);
      const r = zoom / v.zoom;
      commitViewport({ zoom, panX: mx * (1 - r) + v.panX * r, panY: my * (1 - r) + v.panY * r });
      pinchRef.current.dist = dist;
      return;
    }

    const drag = nodeDragRef.current;
    if (drag) {
      const dx = e.clientX - drag.startMx;
      const dy = e.clientY - drag.startMy;
      if (!didDragRef.current) {
        if (Math.hypot(dx, dy) < DRAG_PX) return;
        startDrag(e);
      }
      const { zoom } = viewportRef.current;
      const { w, h } = dimsRef.current;
      const x = drag.startDx + (dx / zoom / w) * 100;
      const y = drag.startDy + (dy / zoom / h) * 100;
      nodePosRef.current = { ...nodePosRef.current, [drag.id]: { x, y } };
      const nodeEl = nodeElsRef.current.get(drag.id);
      if (nodeEl) { nodeEl.style.setProperty("--nx", `${x}%`); nodeEl.style.setProperty("--ny", `${y}%`); }
      // Only this thinker's lines are redrawn.
      for (const edge of adjacency.get(drag.id) ?? []) {
        const a = nodePosRef.current[edge.from._id];
        const b = nodePosRef.current[edge.to._id];
        if (a && b) pathElsRef.current.get(edge.key)?.setAttribute("d", edgePath(edge.kind, a, b, w, h));
      }
      return;
    }

    const pan = panRef.current;
    if (pan) {
      const dx = e.clientX - pan.x;
      const dy = e.clientY - pan.y;
      if (!didDragRef.current) {
        if (Math.hypot(dx, dy) < DRAG_PX) return;
        startDrag(e);
        stopCameraAnimation();
        shiftRef.current = 0;
        applyHoverRef.current(null);
        // Carry on from wherever a camera move was stopped.
        const v = viewportRef.current;
        pan.panX = v.panX - dx;
        pan.panY = v.panY - dy;
      }
      activateWillChange();
      commitViewport({ zoom: viewportRef.current.zoom, panX: pan.panX + dx, panY: pan.panY + dy });
    }
  }, [adjacency, commitViewport, activateWillChange, stopCameraAnimation, startDrag]);

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) pinchRef.current = null;
    if (activePointers.current.size > 0) return;
    if (nodeDragRef.current && didDragRef.current) setNodePos({ ...nodePosRef.current });
    nodeDragRef.current = null;
    panRef.current = null;
    e.currentTarget.removeAttribute("data-dragging");
    // The click that follows a drag is ignored; anything after it counts again.
    if (didDragRef.current) setTimeout(() => { didDragRef.current = false; }, 0);
  }, []);

  const handlePointerLeave = useCallback(() => {
    if (didDragRef.current) return; // a drag holds the pointer; pointerup tidies up
    applyHoverRef.current(null);
    activePointers.current.clear();
    pinchRef.current = null;
    panRef.current = null;
    nodeDragRef.current = null;
  }, []);

  // Created once: every node shares these, so the node list never needs re-rendering for hover or selection.
  const nodeHandlers = useMemo(() => ({
    enter: (id: string) => { if (!panRef.current && !nodeDragRef.current) applyHoverRef.current(id); },
    leave: (id: string) => {
      if (nodeDragRef.current?.id === id) return; // the thinker being dragged keeps its hover look
      if (hoveredIdRef.current === id) applyHoverRef.current(null);
    },
    click: (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if (didDragRef.current) return;
      selectRef.current(selIdRef.current === id ? null : id);
    },
    key: (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.currentTarget.click(); }
    },
    focus: (id: string, e: React.FocusEvent<HTMLDivElement>) => {
      if (e.currentTarget.matches(":focus-visible")) focusNodeRef.current(id);
    },
    blur: (id: string) => { if (hoveredIdRef.current === id) applyHoverRef.current(null); },
    imgError: (id: string) => setImgErrors((prev) => new Set(prev).add(id)),
  }), []);

  // ---------- keys, search, deep links, the title screen ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || !!t?.isContentEditable;
      if (e.key === "/" && !typing && !heroIsUp()) { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape") { closeSearch(); selectRef.current(null); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [closeSearch]);

  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);

  const searchHit = useCallback((q: string) => {
    const f = q.trim().toLowerCase();
    return f ? ordered.find((n) => n.name.toLowerCase().includes(f)) : undefined;
  }, [ordered]);

  // A pause in typing (450ms) lights the first match, as hovering would, and centres the camera on it; Enter opens it.
  // Backspacing doesn't hop through in-between matches, and emptying the box puts the camera back.
  const onSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value;
    const prev = prevSearchRef.current;
    prevSearchRef.current = q;
    setSearchQuery(q);
    if (searchTimerRef.current) { clearTimeout(searchTimerRef.current); searchTimerRef.current = null; }
    if (!q.trim()) {
      applyHover(null);
      const origin = searchOriginRef.current;
      searchOriginRef.current = null;
      if (origin) { shiftRef.current = 0; animateViewportTo(origin); }
      return;
    }
    if (q.length < prev.length) return;
    searchTimerRef.current = setTimeout(() => {
      searchTimerRef.current = null;
      const hit = searchHit(q);
      if (!hit) { applyHover(null); return; }
      if (!searchOriginRef.current) searchOriginRef.current = { ...viewportRef.current };
      applyHover(hit._id);
      centerOnNode(hit._id);
    }, 450);
  };
  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    // Without this the same key press would go on to "click" the panel's close button, which takes focus.
    e.preventDefault();
    const hit = searchHit(e.currentTarget.value);
    if (hit) { searchOriginRef.current = null; closeSearch(); select(hit._id); }
  };

  // Deep link from a thinker page: /?focus=<slug> opens the map on that thinker, a frame after mount.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("focus");
    const node = slug ? nodes.find((n) => n.slug === slug) : undefined;
    if (!node) return;
    const raf = requestAnimationFrame(() => selectRef.current(node._id));
    return () => cancelAnimationFrame(raf);
  }, [nodes]);

  // Leaving the title screen: 0.7s later a picked thinker opens, or "Start here" appears.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onStart = () => {
      const slug = takeStart();
      if (slug === undefined) return;
      const picked = slug ? nodes.find((n) => n.slug === slug) : undefined;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (picked) { selectRef.current(picked._id); return; }
        const first = nodes.find((n) => n.slug === "socrates") ?? ordered[0];
        if (first) setStartHereId(first._id);
      }, reduceMotion() ? 0 : 700);
    };
    onStart(); // the title screen may have closed before the map finished loading
    window.addEventListener(HERO_START_EVENT, onStart);
    return () => { window.removeEventListener(HERO_START_EVENT, onStart); clearTimeout(timer); };
  }, [nodes, ordered]);

  // ---------- render ----------
  // Lines and nodes are memoised: selecting, hovering and panning never rebuild them.
  const edgeEls = useMemo(() => edges.map((edge) => {
    const a = nodePos[edge.from._id];
    const b = nodePos[edge.to._id];
    if (!a || !b) return null;
    const teaching = edge.kind === "lineage";
    return (
      <path
        key={edge.key}
        ref={(el) => { if (el) pathElsRef.current.set(edge.key, el); else pathElsRef.current.delete(edge.key); }}
        d={edgePath(edge.kind, a, b, dims.w, dims.h)}
        fill="none"
        strokeWidth={teaching ? 1.2 : 0.5 + edge.strength * 0.6}
        opacity={teaching ? 0.55 : 0.12 + edge.strength * 0.22}
        className="stroke-zinc-950 dark:stroke-zinc-100"
      />
    );
  }), [edges, nodePos, dims.w, dims.h]);

  const nodeEls = useMemo(() => ordered.map((n) => {
    const size = sizes.get(n._id) ?? 38;
    const photo = !!n.avatarUrl && !imgErrors.has(n._id);
    const years = mapYears(n.birthYear, n.deathYear);
    const h = nodeHandlers;
    const isToday = todayId === n._id;
    const step = pathInfo?.stepOf.get(n._id);
    const label = [n.name, years, isToday && "thinker of the day", step !== undefined && `step ${step + 1} of the path`].filter(Boolean).join(", ");
    return (
      <div
        key={n._id}
        ref={(el) => { if (el) nodeElsRef.current.set(n._id, el); else nodeElsRef.current.delete(n._id); }}
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-pressed="false"
        className="absolute left-(--nx) top-(--ny) z-10 cursor-pointer focus-visible:outline-none"
        data-nodeid={n._id}
        {...(viewedSet.has(n._id) ? { "data-viewed": "" } : undefined)}
        {...(startHereId === n._id ? { "data-start-here": "" } : undefined)}
        {...(step !== undefined ? { "data-in-path": "" } : undefined)}
        onPointerEnter={isTouch ? undefined : () => h.enter(n._id)}
        onPointerLeave={isTouch ? undefined : () => h.leave(n._id)}
        onClick={(e) => h.click(n._id, e)}
        onKeyDown={h.key}
        onFocus={(e) => h.focus(n._id, e)}
        onBlur={() => h.blur(n._id)}
      >
        <div
          data-portrait
          className={`absolute rounded-full overflow-hidden border ${PORTRAIT_CLS[size]} ${
            photo
              ? "bg-zinc-900 border-zinc-950/16 dark:border-stone-100/14 shadow-[0_1px_8px_rgba(26,28,25,0.07)]"
              : "grid place-items-center bg-[#f1efea] dark:bg-stone-800 border-zinc-950/28 dark:border-stone-100/25 shadow-[inset_0_0_0_3px_#f1efea,inset_0_0_0_4px_rgba(9,9,11,0.14),0_1px_8px_rgba(26,28,25,0.06)] dark:shadow-[inset_0_0_0_3px_var(--color-stone-800),inset_0_0_0_4px_rgba(250,250,249,0.16)]"
          }`}
        >
          {photo ? (
            <Image
              src={n.avatarUrl} alt="" fill sizes={`${size}px`}
              draggable={false}
              onError={() => h.imgError(n._id)}
              className="object-cover filter-[grayscale(0.7)_brightness(0.93)_contrast(1.08)] [transition:filter_0.4s]"
            />
          ) : (
            <span className={`font-serif italic leading-none text-zinc-800 dark:text-stone-200 select-none ${INITIAL_CLS[size]}`}>
              {n.name.replace(/^The /, "").charAt(0)}
            </span>
          )}
        </div>

        {isToday && (
          <>
            <span aria-hidden="true" className={`absolute rounded-full border-[1.5px] border-zinc-950 dark:border-stone-100 pointer-events-none ${TODAY_RING_CLS[size]}`} />
            <span aria-hidden="true" className={`absolute left-0 -translate-x-1/2 h-[22px] px-2.5 inline-flex items-center rounded-full bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[10px] leading-none tracking-[0.14em] uppercase whitespace-nowrap pointer-events-none ${TODAY_TAG_CLS[size]}`}>
              Today
            </span>
          </>
        )}

        {step !== undefined && (
          <span
            aria-hidden="true"
            className={`absolute w-[22px] h-[22px] rounded-full grid place-items-center font-sans text-[11px] font-semibold leading-none shadow-[0_0_0_2px_#fafaf9] dark:shadow-[0_0_0_2px_var(--color-stone-900)] pointer-events-none ${STEP_BADGE_CLS[size]} ${
              doneSteps.has(step) || step === currentStep
                ? "bg-zinc-950 text-stone-50 dark:bg-stone-100 dark:text-zinc-950"
                : "bg-stone-50 text-zinc-950 border-[1.5px] border-zinc-950 dark:bg-stone-900 dark:text-stone-100 dark:border-stone-100"
            }`}
          >
            {step + 1}
          </span>
        )}

        <div data-label className={`absolute left-0 -translate-x-1/2 text-center whitespace-nowrap pointer-events-none ${LABEL_TOP_CLS[size]}`}>
          <div data-label-name className="font-serif italic text-[13.5px] leading-[1.25] text-zinc-900 dark:text-stone-100 canvas-label-shadow">
            {shortName(n)}
          </div>
          <div data-label-years className="hidden md:block mt-0.5 font-sans text-[11px] leading-[normal] tracking-[0.06em] text-zinc-600 dark:text-stone-400 canvas-label-shadow-sm">
            {years}
          </div>
        </div>
      </div>
    );
  }), [ordered, sizes, imgErrors, viewedSet, startHereId, isTouch, nodeHandlers, todayId, pathInfo, doneSteps, currentStep]);

  // The path's line: straight from one thinker step to the next, under the portraits.
  const pathLine = useMemo(() => {
    if (!pathInfo || pathInfo.line.length < 2) return null;
    const pts = pathInfo.line.flatMap((id) => (nodePos[id] ? [nodePos[id]] : []));
    return `M ${pts.map((p) => `${((p.x / 100) * dims.w).toFixed(1)} ${((p.y / 100) * dims.h).toFixed(1)}`).join(" L ")}`;
  }, [pathInfo, nodePos, dims.w, dims.h]);

  const selectedNode = selectedId ? (nodeMap.get(selectedId) ?? null) : null;
  const startNode = startHereId && entered ? nodeMap.get(startHereId) : undefined;
  const startPos = startHereId ? nodePos[startHereId] : undefined;
  const chromeFade = "transition-opacity duration-600 delay-300 ease-[cubic-bezier(0.22,1,0.36,1)]";

  if (nodes.length === 0) {
    return <div className="flex items-center justify-center h-screen font-serif italic text-slate-500 dark:text-stone-400">No lineage data found.</div>;
  }

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Philosopher lineage canvas"
      className="parchment-bg fixed inset-y-0 right-0 left-0 md:left-20 overflow-hidden select-none touch-none cursor-grab data-dragging:cursor-grabbing"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        // A click on the map itself closes the panel (and clears "Start here").
        if (didDragRef.current) return;
        if ((e.target as HTMLElement).closest("a, button, input, [data-search], [data-bar], [data-panel]")) return;
        select(null);
      }}
    >
      {/* Title */}
      <div
        className={`letterpress hidden md:block absolute top-[22px] right-9 text-right pointer-events-none z-0 ${chromeFade}`}
        style={{ opacity: entered ? 1 : 0 }}
      >
        <div className="font-serif italic text-[26px] font-medium leading-[normal] tracking-[-0.015em] text-zinc-900/70 dark:text-stone-100/55">
          The Living Manuscript
        </div>
        <div className="mt-1 font-sans text-xs leading-[normal] tracking-[0.04em] text-zinc-600 dark:text-stone-400">
          {nodes.length} {nodes.length === 1 ? "thinker" : "thinkers"}, oldest on the left
        </div>
      </div>

      {/* Search */}
      {searchOpen && (
        <div
          data-search
          className="absolute top-[22px] left-6 z-80 flex items-center gap-2.5 w-[300px] max-w-[calc(100%-3rem)] px-3.5 py-[9px] rounded-md bg-stone-50/98 dark:bg-stone-900/98 border border-zinc-700/20 dark:border-zinc-500/20 shadow-[0_8px_32px_rgba(26,28,25,0.18)] text-zinc-700 dark:text-zinc-400 animate-[rise_0.2s_cubic-bezier(0.22,1,0.36,1)]"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden="true">
            <circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" />
          </svg>
          <input
            ref={searchRef}
            type="text"
            autoComplete="off"
            value={searchQuery}
            onChange={onSearchChange}
            onKeyDown={onSearchKey}
            placeholder="Search philosophers…"
            aria-label="Search philosophers"
            className="flex-1 min-w-0 px-0.5 py-px border-0 outline-none bg-transparent font-serif italic text-[17px] leading-[normal] text-zinc-950 dark:text-stone-100"
          />
          {isTouch ? (
            <button
              type="button"
              onClick={closeSearch}
              aria-label="Close search"
              className="touch-target shrink-0 -mr-1.5 flex items-center justify-center bg-transparent border-none cursor-pointer text-zinc-600 dark:text-stone-400"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          ) : (
            <span className="shrink-0 font-sans text-[11px] tracking-[0.12em] text-zinc-600 dark:text-stone-400" aria-hidden="true">ESC</span>
          )}
        </div>
      )}

      {/* Top left: the path being walked, or today's thinker (the search box takes this spot while open) */}
      {activePath && !searchOpen && (
        <div data-panel="" className="absolute top-[22px] left-6 z-30 flex items-center gap-2.5 h-10 pl-4 pr-1 rounded-full bg-stone-50/96 dark:bg-stone-900/96 border border-zinc-950/14 dark:border-stone-100/15 shadow-[0_2px_12px_rgba(17,21,26,0.08)]">
          <span className="font-cinzel text-[10.5px] leading-none tracking-[0.14em] uppercase text-zinc-600 dark:text-stone-400">Path</span>
          <span className="font-serif italic text-[17px] leading-none text-zinc-950 dark:text-stone-100 whitespace-nowrap">{activePath.title}</span>
          <button
            type="button"
            onClick={exitPath}
            aria-label="Leave the path"
            className="touch-target w-8 h-8 grid place-items-center rounded-full border-0 bg-zinc-950/6 dark:bg-stone-100/8 text-zinc-700 dark:text-stone-300 cursor-pointer transition-colors duration-200 hover:bg-zinc-950/12 dark:hover:bg-stone-100/15"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}
      {/* Hidden while a thinker is open: the camera may have slid the map under it. */}
      {today.node && todayId && !today.closed && !searchOpen && !selectedNode && (
        <TodayCard
          node={today.node}
          onShow={() => select(today.node!._id)}
          onClose={today.close}
          className={`absolute top-[22px] left-6 z-30 w-[min(600px,calc(100%-300px))] ${chromeFade}`}
          style={{ opacity: entered ? 1 : 0 }}
        />
      )}

      {/* Canvas layer: the transform is written directly (commitViewport) */}
      <div
        ref={canvasLayerRef}
        style={{ transform: viewportTransform(initialViewport) }}
        className="absolute inset-0 origin-top-left"
        {...(activePath ? { "data-path-mode": "" } : undefined)}
      >
        <svg data-edges className="absolute inset-0 w-full h-full pointer-events-none z-1 overflow-visible" viewBox={`0 0 ${dims.w} ${dims.h}`} aria-hidden="true">
          {edgeEls}
        </svg>

        {pathLine && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-2 overflow-visible" viewBox={`0 0 ${dims.w} ${dims.h}`} aria-hidden="true">
            <path d={pathLine} fill="none" strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" className="stroke-zinc-950 dark:stroke-stone-100" />
          </svg>
        )}

        {/* "Start here": beside the node but outside it, so other hovers don't fade it */}
        {startNode && startPos && (
          <div className="absolute z-50 pointer-events-none" style={{ left: `${startPos.x}%`, top: `${startPos.y}%` }}>
            <StartHere node={startNode} nodeMap={nodeMap} />
          </div>
        )}

        {nodeEls}
      </div>

      {/* Hover card: subscribes to the hover store, so hovering never re-renders the map */}
      <HoverCard store={hoverStore} selectedId={selectedId} bottom={isTouch ? 120 : barH + 20} />

      {isTouch ? (
        /* Touch: compact floating controls */
        <div
          className={`fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-20 flex items-center gap-2 ${chromeFade}`}
          style={{ opacity: entered ? 1 : 0 }}
        >
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="Search philosophers"
            className="touch-target flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-[14px] border border-zinc-200 dark:border-zinc-700 shadow-[0_2px_12px_rgba(17,21,26,0.10)] font-sans text-[10px] font-medium tracking-widest text-zinc-700 dark:text-zinc-400 cursor-pointer transition-colors duration-200 hover:text-zinc-950 dark:hover:text-stone-100"
          >
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
            Search
          </button>
          <span
            ref={zoomDisplayRef}
            className="h-8 flex items-center px-3.5 rounded-full bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-[14px] border border-zinc-200 dark:border-zinc-700 shadow-[0_2px_12px_rgba(17,21,26,0.10)] font-sans text-[10px] font-medium tracking-widest text-slate-500 dark:text-stone-400"
          >
            100%
          </span>
        </div>
      ) : (
        /* Desktop tips bar */
        <div
          data-bar
          ref={barRef}
          className={`fixed bottom-0 left-20 right-0 px-12 py-3 flex gap-13 items-center border-t border-zinc-100 dark:border-zinc-800 bg-stone-50/96 dark:bg-stone-900/96 backdrop-blur-[14px] z-20 ${chromeFade}`}
          style={{ opacity: entered ? 1 : 0 }}
        >
          {[
            { action: "DRAG NODE",      label: "To reposition thinkers" },
            { action: "HOVER PORTRAIT", label: "To surface ideas"        },
            { action: "CLICK NODE",     label: "To read the full entry"  },
          ].map(({ action, label }, i) => (
            <div key={action} className={`pointer-events-none${i >= 2 ? " hidden md:block" : ""}`}>
              <div className="font-sans text-[10px] font-medium tracking-widest text-slate-500 dark:text-stone-400 mb-1">{action}</div>
              <div className="font-serif italic text-base text-zinc-950 dark:text-stone-100">{label}</div>
            </div>
          ))}
          <div className="pointer-events-none">
            <div className="font-sans text-[10px] font-medium tracking-widest text-zinc-700 dark:text-zinc-400 mb-1">/ to search</div>
            <div className="font-serif italic text-base text-zinc-950 dark:text-stone-100">Focus the search bar</div>
          </div>
          <span
            ref={zoomDisplayRef}
            className="ml-auto font-sans text-[10px] font-medium tracking-widest text-slate-500 dark:text-stone-400 opacity-40"
          >
            100%
          </span>
        </div>
      )}

      {/* Path panel: the path's steps, while no thinker is open over it */}
      {activePath && !selectedNode && (
        <PathPanel
          key={activePath.slug}
          path={activePath}
          done={doneSteps}
          bottomInset={isTouch ? 0 : barH}
          onShowStep={showStep}
          onOpenThinker={select}
          onClose={exitPath}
        />
      )}

      {/* Thinker panel: stays mounted while moving between thinkers (it slides in once) */}
      {selectedNode && (
        <PhilosopherPanel
          node={selectedNode}
          allNodes={nodes}
          schools={schools}
          visited={trail}
          onClose={closePanel}
          onNavigate={select}
          bottomInset={isTouch ? 0 : barH}
        />
      )}
    </div>
  );
}
