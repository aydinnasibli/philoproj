"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { InfluenceLink, LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import type { LinkNature } from "@/db/schema";
import { lifeLabel } from "@/components/map-panel/parts";
import { MyMapButton, MyMapStatus, useMyMap } from "@/components/map-panel/MyMap";
import MapPanel from "@/components/map-panel/MapPanel";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { lastName, shortName } from "@/lib/thinker-names";

/* /network: every thinker on one spiral, the newest at the rim and Thales at its heart.
 * Scrolling walks back in time. The spiral is a logarithmic one, so travelling along it is a
 * zoom that never changes the shape on screen: the arm stays still while the thinkers slide
 * along it, rising out of the centre, reaching the reading spot at full size, then passing by
 * and fading, like walking down a tunnel. The thinker at the reading spot is "the front":
 * the caption names them and their connections are drawn. Everything is painted on one
 * canvas, so it stays fast with hundreds of thinkers. */

type Props = { nodes: LineageNode[]; schools: SchoolWithPhilosophers[] };
type Strength = InfluenceLink["strength"];
/** How the other thinker stands to this one. */
type Kind = "teacher" | "student" | "influence" | "influenced";
type Link = { to: number; strength: Strength; kind: Kind; nature?: LinkNature };

/** How much bigger the spiral gets with each turn. */
const K = 2.4;
const B = Math.log(K) / (2 * Math.PI);
/** Smoothing of the travel, in ms (time to cover about two thirds of the way to the target). */
const EASE_MS = 140;

const RIBBON_ALPHA: Record<Strength, number> = { strong: 0.5, medium: 0.36, weak: 0.24 };
/** A ribbon's width where it leaves the thinker in front, in px; it narrows to a point. */
const RIBBON_WIDTH: Record<Strength, number> = { strong: 3.6, medium: 2.6, weak: 1.8 };
/** With "My map" on, how much of a thinker who is not on it still shows; more for the one in front. */
const NOT_MINE = 0.16;
const NOT_MINE_FRONT = 0.45;
const RIBBON_STEPS = 44;
const LINK_GROW_MS = 650;
/** How far a ribbon to a thinker who has faded out or left the screen reaches, in px. */
const STUB_PX = 70;
/** Broad periods, by the year each begins, named so they fit every tradition on the spiral.
 * By date, not by era: eras are per tradition, and in birth order they interleave. */
const PERIODS = [
  { from: -Infinity, name: "The ancient world", short: "Ancient" },
  { from: 500, name: "The medieval world", short: "Medieval" },
  { from: 1450, name: "The early modern age", short: "Early modern" },
  { from: 1750, name: "The modern age", short: "Modern" },
  { from: 1900, name: "The twentieth century", short: "20th century" },
] as const;
const periodOf = (year: number) => PERIODS.findLastIndex((p) => year >= p.from);
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const yearLabel = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);

/** Every pair of connected thinkers once, in both directions, by index, with how they are tied.
 * A pair that is both teacher and student and an influence counts as teacher and student. */
function buildLinks(nodes: LineageNode[]): Link[][] {
  const index = new Map(nodes.map((n, i) => [n._id, i]));
  const rank: Record<Strength, number> = { strong: 0, medium: 1, weak: 2 };
  const pairs = new Map<string, { strength: Strength; teacher?: string; influencer?: string; nature?: LinkNature }>();
  const add = (a: string, b: string, s: Strength, role: { teacher?: string; influencer?: string; nature?: LinkNature }) => {
    if (a === b || !index.has(a) || !index.has(b)) return;
    const key = a < b ? `${a}|${b}` : `${b}|${a}`;
    const was = pairs.get(key);
    if (!was) { pairs.set(key, { strength: s, ...role }); return; }
    if (rank[s] < rank[was.strength]) was.strength = s;
    was.teacher ??= role.teacher;
    if (!was.influencer) Object.assign(was, { influencer: role.influencer, nature: role.nature });
  };
  for (const n of nodes) {
    for (const l of n.mentors) add(n._id, l.id, l.strength, { teacher: l.id });
    for (const l of n.students) add(n._id, l.id, l.strength, { teacher: n._id });
    for (const l of n.influences) add(n._id, l.id, l.strength, { influencer: l.id, nature: l.nature });
  }
  const out: Link[][] = nodes.map(() => []);
  for (const [key, p] of pairs) {
    const [a, b] = key.split("|");
    // How `other` stands to `self`.
    const kind = (other: string): Kind =>
      p.teacher ? (p.teacher === other ? "teacher" : "student") : p.influencer === other ? "influence" : "influenced";
    const nature = p.teacher ? undefined : p.nature;
    out[index.get(a)!].push({ to: index.get(b)!, strength: p.strength, kind: kind(b), nature });
    out[index.get(b)!].push({ to: index.get(a)!, strength: p.strength, kind: kind(a), nature });
  }
  return out;
}

/**
 * Where each thinker sits on the spiral (its angle, in radians from Thales) and how big it is
 * (radius as a share of its distance from the centre). Neighbours are kept far enough apart for
 * their portraits and names, and a long gap in time leaves a longer stretch of thread.
 */
function buildLayout(nodes: LineageNode[], links: Link[][], phi: number) {
  const theta: number[] = [];
  const mu: number[] = [];
  let th = 0;
  nodes.forEach((n, i) => {
    mu[i] = Math.min(0.068, 0.024 + 0.0075 * Math.sqrt(links[i].length));
    if (i > 0) {
      const gap = n.birthYear - nodes[i - 1].birthYear;
      th += Math.max((mu[i] + mu[i - 1]) * 1.12 + 0.01, 1.35 * phi) + Math.min(0.4, Math.max(0, gap - 20) * 0.0022);
    }
    theta[i] = th;
  });
  return { theta, mu };
}

/** The name on the spiral: the surname, unless two thinkers share it. */
function spiralNames(nodes: LineageNode[]): string[] {
  const count = new Map<string, number>();
  for (const n of nodes) count.set(lastName(n), (count.get(lastName(n)) ?? 0) + 1);
  return nodes.map((n) => ((count.get(lastName(n)) ?? 0) > 1 ? shortName(n) : lastName(n)));
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

type Engine = {
  travelTo: (i: number, instant?: boolean) => void;
  /** Travels to a thinker however far away, without easing through everyone in between. */
  visit: (i: number) => void;
  /** The index of the thinker in front. */
  front: () => number;
  travelBy: (d: number) => void;
  /** Something it draws from has changed. */
  redraw: () => void;
};

export default function SpiralNetwork({ nodes, schools }: Props) {
  const N = nodes.length;
  const isMobile = useIsMobile() ?? false;
  const links = useMemo(() => buildLinks(nodes), [nodes]);
  const names = useMemo(() => spiralNames(nodes), [nodes]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yearRef = useRef<HTMLSpanElement>(null);
  const railThumbRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const panelOpenRef = useRef(false);

  const map = useMyMap(nodes);
  const mineRef = useRef(map.mine);
  useEffect(() => {
    mineRef.current = map.mine;
    engine.current?.redraw();
    // The map opens on the newest thinker. Left there, the one in front would be the largest thing on "My map"
    // without being on it, so go to the reader's own.
    const here = engine.current?.front();
    if (!map.mine || here === undefined || map.mine.has(nodes[here].slug)) return;
    engine.current?.visit(nodes.findIndex((n) => n.slug === map.latest));
  }, [map.mine, map.latest, nodes]);

  const [front, setFront] = useState(N - 1);
  const [selected, setSelected] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<number[] | null>(null);
  const [hit, setHit] = useState(0);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchBox = useRef<HTMLInputElement>(null);

  const selectedNode = selected ? nodes.find((n) => n._id === selected) ?? null : null;
  const frontNode = nodes[front];
  const period = periodOf(nodes[front]?.birthYear ?? 0);
  // Where each period starts on the rail, as a thinker index (N when no thinker falls in it).
  const periodStarts = useMemo(
    () => PERIODS.map((p, k) => (k === 0 ? 0 : (i => (i < 0 ? N : i))(nodes.findIndex((n) => n.birthYear >= p.from)))),
    [nodes, N],
  );
  const frontTies = useMemo(() => {
    const ls = links[front] ?? [];
    const by = ls.filter((l) => l.kind === "teacher" || l.kind === "influence").length;
    return { by, of: ls.length - by };
  }, [links, front]);

  useEffect(() => {
    panelOpenRef.current = !!selected;
  }, [selected]);

  // ── The engine: camera, drawing and input, all outside React so nothing re-renders per frame. ──
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || N === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, dpr = 1, narrow = false;
    let layout = buildLayout(nodes, links, 0.055);
    let phi = 0.055;

    // Travel state: c is the front's index, fractional between thinkers.
    const startSlug = new URLSearchParams(window.location.search).get("thinker");
    const startAt = startSlug ? nodes.findIndex((n) => n.slug === startSlug) : -1;
    let c = startAt >= 0 ? startAt : N - 1;
    let target = c;
    let cx = 0, cxTarget = 0;
    let hover = -1;
    let shownFront = -1;
    let dirty = true;
    let raf = 0;
    let linkFocus = -1, linkStart = 0;
    let last = performance.now();

    // Portraits, made grey once when they arrive.
    const faces: (HTMLCanvasElement | null)[] = nodes.map(() => null);
    nodes.forEach((n, i) => {
      if (!n.avatarUrl) return;
      const img = new Image();
      img.decoding = "async";
      img.src = `/_next/image?url=${encodeURIComponent(n.avatarUrl)}&w=128&q=75`;
      img.onload = () => {
        const s = 128;
        const off = document.createElement("canvas");
        off.width = off.height = s;
        const o = off.getContext("2d", { willReadFrequently: true });
        if (!o) return;
        const k = Math.max(s / img.naturalWidth, s / img.naturalHeight);
        const w = img.naturalWidth * k, h = img.naturalHeight * k;
        o.drawImage(img, (s - w) / 2, (s - h) * 0.3, w, h);
        try {
          const data = o.getImageData(0, 0, s, s);
          const p = data.data;
          for (let j = 0; j < p.length; j += 4) {
            const g = 0.3 * p[j] + 0.59 * p[j + 1] + 0.11 * p[j + 2];
            p[j] = p[j + 1] = p[j + 2] = g;
          }
          o.putImageData(data, 0, 0);
        } catch {
          // A portrait that can't be read stays in colour.
        }
        faces[i] = off;
        dirty = true;
      };
    });

    // Colours and type come from the page, so dark mode and the site's font apply.
    let ink = "#18181b", muted = "#71717a", paper = "#fafaf9", sheet = "#f4f4f5";
    let serif = "Georgia, serif";
    const readTheme = () => {
      const dark = document.documentElement.classList.contains("dark");
      ink = dark ? "#f5f5f4" : "#18181b";
      muted = dark ? "#a8a29e" : "#71717a";
      paper = dark ? "#1c1917" : "#fafaf9";
      sheet = dark ? "#292524" : "#ececea";
      const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-eb-garamond").trim();
      serif = fam ? `${fam}, Georgia, serif` : "Georgia, serif";
      dirty = true;
    };
    readTheme();
    const themeWatch = new MutationObserver(readTheme);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.fonts?.ready.then(() => { dirty = true; });

    // Screen geometry: where the spiral's centre sits and how far out the reading spot is.
    let cy = 0, rhoStar = 1, alpha0 = 0;
    const panelWidth = () => (panelOpenRef.current && !narrow ? Math.min(400, window.innerWidth * 0.4) : 0);
    const frame = () => {
      const pw = panelWidth();
      const avail = W - pw;
      if (narrow) {
        cxTarget = W * 0.37;
        cy = H * 0.46;
        rhoStar = Math.min(W * 0.37, H * 0.21);
        alpha0 = -0.5;
        return;
      } else {
        cxTarget = pw ? avail * 0.42 : W * 0.5;
        cy = H * 0.5;
        rhoStar = Math.min(H * 0.4, avail * 0.3);
      }
      alpha0 = -0.18;
    };

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      const wasNarrow = narrow;
      narrow = W < 700;
      const nextPhi = narrow ? 0.075 : 0.055;
      if (nextPhi !== phi || wasNarrow !== narrow) {
        phi = nextPhi;
        layout = buildLayout(nodes, links, phi);
      }
      frame();
      if (!cx) cx = cxTarget;
      dirty = true;
    };

    const thetaAt = (k: number) => {
      const i = clamp(Math.floor(k), 0, N - 1);
      const j = Math.min(N - 1, i + 1);
      return layout.theta[i] + (layout.theta[j] - layout.theta[i]) * (k - i);
    };
    const yearAt = (k: number) => {
      const i = clamp(Math.floor(k), 0, N - 1);
      const j = Math.min(N - 1, i + 1);
      return Math.round(nodes[i].birthYear + (nodes[j].birthYear - nodes[i].birthYear) * (k - i));
    };

    // Positions of the last frame, for hit-testing.
    const px = new Float32Array(N), py = new Float32Array(N), pm = new Float32Array(N), pa = new Float32Array(N);

    const fadeOf = (rho: number) => {
      const out0 = rhoStar * 1.12, out1 = rhoStar * 1.65;
      const passing = rho <= out0 ? 1 : rho >= out1 ? 0 : 1 - smooth((rho - out0) / (out1 - out0));
      const depth = 0.28 + 0.72 * Math.min(1, rho / (rhoStar * 0.85));
      return passing * depth;
    };

    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const thc = thetaAt(c);
      const toScreen = (u: number) => {
        const rho = rhoStar * Math.exp(B * u);
        const a = alpha0 + u;
        return [cx + rho * Math.cos(a), cy + rho * Math.sin(a), rho] as const;
      };

      // The thread: from just inside Thales to just past the newest thinker.
      const u0 = Math.max(layout.theta[0] - thc - 0.35, Math.log(0.6 / rhoStar) / B);
      const u1 = Math.min(layout.theta[N - 1] - thc + 0.5, Math.log(1.7) / B);
      ctx.lineWidth = 1;
      ctx.strokeStyle = muted;
      // In pieces so each can fade on its own. Each piece ends exactly where the next begins: stepping
      // by a float could stop one step short and leave a visible gap where the spiral is widest.
      for (let u = u0; u < u1; u += 0.25) {
        const [, , rho] = toScreen(u);
        ctx.globalAlpha = 0.55 * fadeOf(rho);
        const end = Math.min(u + 0.25, u1), n = Math.max(1, Math.ceil((end - u) / 0.02));
        ctx.beginPath();
        for (let k = 0; k <= n; k++) {
          const [x, y] = toScreen(u + ((end - u) * k) / n);
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Every thinker's place this frame.
      for (let i = 0; i < N; i++) {
        const [x, y, rho] = toScreen(layout.theta[i] - thc);
        px[i] = x; py[i] = y; pm[i] = layout.mu[i] * rho; pa[i] = fadeOf(rho);
      }

      const f = clamp(Math.round(c), 0, N - 1);
      const focus = hover >= 0 ? hover : f;
      const related = new Set<number>([focus, ...links[focus].map((l) => l.to)]);
      const dimOthers = hover >= 0;
      const mine = mineRef.current;
      const own = (i: number) => (!mine || mine.has(nodes[i].slug) ? 1 : i === f ? NOT_MINE_FRONT : NOT_MINE);

      // The focus's connections, as ribbons of ink. Each leaves the portrait's rim at its own spot,
      // hair-thin, then those to older thinkers draw together toward the centre and fan out again,
      // like a delta; those to younger thinkers arc gently along the inside of the arm. They grow
      // out when the focus changes at rest.
      const now = performance.now();
      // Only a focus reached at rest grows in: while travelling, every passing thinker would restart it.
      const travelling = Math.abs(target - c) > 0.02;
      if (focus !== linkFocus) { linkFocus = focus; linkStart = travelling ? -Infinity : now; }
      const grow = reduceMotion ? 1 : Math.min(1, (now - linkStart) / LINK_GROW_MS);
      if (grow < 1) dirty = true;
      const reach = 1 - (1 - grow) ** 3;
      const fx = px[focus], fy = py[focus], rim = pm[focus] + 4;
      const hubX = fx + (cx - fx) * 0.45, hubY = fy + (cy - fy) * 0.45;
      ctx.fillStyle = ink;
      for (const l of links[focus]) {
        const j = l.to, a0 = pa[focus], a1 = pa[j];
        if (Math.max(a0, a1) < 0.03) continue;
        // A thinker who has faded out (or left the screen) gets only a short stub pointing their way.
        const gone = a1 < 0.12 || Math.hypot(px[j] - cx, py[j] - cy) > rhoStar * 1.25;
        const past = j < focus;
        const dx = px[j] - fx, dy = py[j] - fy, d = Math.hypot(dx, dy) || 1;
        // A stub is a fixed short length, not a share of the path: to a thinker far off screen a share
        // would still cross the whole page.
        const span = gone ? clamp(STUB_PX / d, 0.03, 0.28) : 1;
        const steps = Math.max(3, Math.round(RIBBON_STEPS * reach * span));
        let h1x: number, h1y: number, h2x: number, h2y: number;
        // Close older neighbours take a direct arc too: through the trunk they would loop back on themselves.
        if (past && d > rhoStar * 0.7) {
          h1x = hubX; h1y = hubY;
          h2x = px[j] + (cx - px[j]) * 0.3; h2y = py[j] + (cy - py[j]) * 0.3;
        } else {
          h1x = fx + dx / 3 + (cx - fx) * 0.12; h1y = fy + dy / 3 + (cy - fy) * 0.12;
          h2x = fx + (dx * 2) / 3 + (cx - fx) * 0.12; h2y = fy + (dy * 2) / 3 + (cy - fy) * 0.12;
        }
        // Start on the rim, aimed between the trunk and the thinker, so the ribbons fan out like rays.
        let ux = (h1x - fx) / (Math.hypot(h1x - fx, h1y - fy) || 1) + dx / d;
        let uy = (h1y - fy) / (Math.hypot(h1x - fx, h1y - fy) || 1) + dy / d;
        const ul = Math.hypot(ux, uy) || 1;
        ux /= ul; uy /= ul;
        const sx = fx + ux * rim, sy = fy + uy * rim;
        const w0 = RIBBON_WIDTH[l.strength];
        const left: number[] = [], right: number[] = [];
        for (let k = 0; k <= steps; k++) {
          const t = k / RIBBON_STEPS, m = 1 - t;
          const x = m * m * m * sx + 3 * m * m * t * h1x + 3 * m * t * t * h2x + t * t * t * px[j];
          const y = m * m * m * sy + 3 * m * m * t * h1y + 3 * m * t * t * h2y + t * t * t * py[j];
          const tx = 3 * m * m * (h1x - sx) + 6 * m * t * (h2x - h1x) + 3 * t * t * (px[j] - h2x);
          const ty = 3 * m * m * (h1y - sy) + 6 * m * t * (h2y - h1y) + 3 * t * t * (py[j] - h2y);
          const tl = Math.hypot(tx, ty) || 1;
          // Hair-thin at the rim, full width a little way out, then narrowing to the far end.
          const swell = Math.min(1, t / 0.12);
          const w = (w0 * swell * Math.max(0, 1 - t / span) ** 1.4 + (gone ? 0 : 0.5)) / 2;
          left.push(x - (ty / tl) * w, y + (tx / tl) * w);
          right.push(x + (ty / tl) * w, y - (tx / tl) * w);
        }
        ctx.globalAlpha = RIBBON_ALPHA[l.strength] * Math.max(a0, a1) * (gone ? 0.45 : 1);
        ctx.beginPath();
        ctx.moveTo(left[0], left[1]);
        for (let k = 2; k < left.length; k += 2) ctx.lineTo(left[k], left[k + 1]);
        for (let k = right.length - 2; k >= 0; k -= 2) ctx.lineTo(right[k], right[k + 1]);
        ctx.closePath();
        ctx.fill();
      }

      // Portraits, oldest (innermost) first so the nearer ones sit on top.
      for (let i = 0; i < N; i++) {
        let a = pa[i];
        if (a < 0.02) continue;
        const x = px[i], y = py[i], m = pm[i];
        if (x < -80 || y < -80 || x > W + 80 || y > H + 80) continue;
        const near = related.has(i);
        if (dimOthers && !near) a *= 0.28;
        // The paper behind a thinker keeps its strength, so the thread never runs through a faint face.
        const ground = a;
        a *= own(i);
        ctx.globalAlpha = a;
        if (m < 1.6) {
          ctx.fillStyle = ink;
          ctx.globalAlpha = a * 0.7;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.7, m), 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        ctx.globalAlpha = ground;
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.arc(x, y, m + 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a;
        const face = faces[i];
        if (face) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(x, y, m, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(face, x - m, y - m, 2 * m, 2 * m);
          ctx.restore();
        } else {
          ctx.fillStyle = sheet;
          ctx.beginPath();
          ctx.arc(x, y, m, 0, Math.PI * 2);
          ctx.fill();
          if (m > 6) {
            ctx.fillStyle = ink;
            ctx.font = `italic ${m * 1.05}px ${serif}`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(names[i].charAt(0), x, y + m * 0.05);
          }
        }
        ctx.strokeStyle = ink;
        ctx.lineWidth = i === focus ? 1.6 : near && focus !== i ? 1.1 : 0.7;
        ctx.beginPath();
        ctx.arc(x, y, m, 0, Math.PI * 2);
        ctx.stroke();
        if (i === f) {
          ctx.lineWidth = 1;
          ctx.globalAlpha = a * 0.6;
          ctx.beginPath();
          ctx.arc(x, y, m + 5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Names, set along the radius and turned so they always read left to right.
      ctx.textBaseline = "middle";
      for (let i = 0; i < N; i++) {
        let a = pa[i];
        if (a < 0.05) continue;
        const rho = Math.hypot(px[i] - cx, py[i] - cy);
        const fs = phi * rho;
        const near = related.has(i);
        if (fs < (near ? 7.5 : 10.5)) continue;
        a *= own(i);
        if (dimOthers && !near) a *= 0.28;
        const ang = Math.atan2(py[i] - cy, px[i] - cx);
        const left = Math.cos(ang) < 0;
        const d = pm[i] + fs * 0.45;
        ctx.save();
        ctx.translate(px[i] + Math.cos(ang) * d, py[i] + Math.sin(ang) * d);
        ctx.rotate(left ? ang + Math.PI : ang);
        ctx.globalAlpha = a;
        ctx.fillStyle = ink;
        // The name alone: the front thinker's year is in the caption, and the rail shows where you are.
        ctx.font = `italic ${i === f || i === hover ? 500 : 400} ${fs}px ${serif}`;
        ctx.textAlign = left ? "right" : "left";
        ctx.fillText(names[i], 0, 0);
        ctx.restore();
      }

      // Hovering a thinker tied to the one in front says how they are tied, in a tag on the inner side.
      const tie = hover >= 0 && hover !== f ? links[f].find((l) => l.to === hover) : undefined;
      if (tie && pa[hover] > 0.05) {
        const who = names[f];
        const text = tie.nature === "critic"
          ? tie.kind === "influence" ? `Criticised by ${who}` : `Argued against ${who}`
          : tie.nature === "disputed"
          ? tie.kind === "influence" ? `Perhaps influenced ${who}` : `Perhaps influenced by ${who}`
          : { teacher: `Taught ${who}`, student: `Student of ${who}`, influence: `Influenced ${who}`, influenced: `Influenced by ${who}` }[tie.kind];
        ctx.font = `500 12px ${SANS}`;
        const tw = ctx.measureText(text).width + 18;
        const ang = Math.atan2(py[hover] - cy, px[hover] - cx);
        const d = pm[hover] + 10 + tw / 2;
        const x = clamp(px[hover] - Math.cos(ang) * d, tw / 2 + 4, W - tw / 2 - 4);
        const y = clamp(py[hover] - Math.sin(ang) * (pm[hover] + 18), 14, H - 14);
        ctx.globalAlpha = 1;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.roundRect(x - tw / 2, y - 11, tw, 22, 11);
        ctx.fill();
        ctx.fillStyle = paper;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, x, y + 0.5);
      }
      ctx.globalAlpha = 1;
    };

    const syncChrome = () => {
      if (yearRef.current) yearRef.current.textContent = yearLabel(yearAt(c));
      const t = N > 1 ? c / (N - 1) : 1;
      if (railThumbRef.current) railThumbRef.current.style.top = `${(1 - t) * 100}%`;
      if (railRef.current) {
        railRef.current.setAttribute("aria-valuenow", String(Math.round(c)));
        railRef.current.setAttribute("aria-valuetext", `${nodes[clamp(Math.round(c), 0, N - 1)].name}, born ${yearLabel(nodes[clamp(Math.round(c), 0, N - 1)].birthYear)}`);
      }
      const f = clamp(Math.round(c), 0, N - 1);
      if (f !== shownFront) {
        shownFront = f;
        setFront(f);
      }
    };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(64, now - last);
      last = now;
      frame();
      const k = reduceMotion ? 1 : 1 - Math.exp(-dt / EASE_MS);
      if (Math.abs(target - c) > 0.0005) { c += (target - c) * k; dirty = true; } else if (c !== target) { c = target; dirty = true; }
      if (Math.abs(cxTarget - cx) > 0.3) { cx += (cxTarget - cx) * (reduceMotion ? 1 : 1 - Math.exp(-dt / 160)); dirty = true; } else if (cx !== cxTarget) { cx = cxTarget; dirty = true; }
      if (!dirty) return;
      dirty = false;
      draw();
      syncChrome();
    };

    const travelTo = (i: number, instant = false) => {
      target = clamp(i, 0, N - 1);
      if (instant) c = target;
      dirty = true;
    };
    const travelBy = (d: number) => travelTo(target + d);
    const visit = (i: number) => {
      // Cut to a few short of it, glide the rest.
      if (Math.abs(i - c) > 8) travelTo(i + (i > c ? -5 : 5), true);
      travelTo(i);
    };
    engine.current = { travelTo, travelBy, visit, front: () => clamp(Math.round(c), 0, N - 1), redraw: () => { dirty = true; } };

    // ── Input ──
    const firstMove = () => setMoved(true);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      travelBy(-dy / 60);
      firstMove();
    };
    const hitTest = (x: number, y: number) => {
      let best = -1, bestD = Infinity;
      for (let i = 0; i < N; i++) {
        if (pa[i] < 0.08) continue;
        const d = Math.hypot(x - px[i], y - py[i]);
        const reach = Math.max(pm[i] + 4, 9);
        if (d < reach && d - pm[i] < bestD) { best = i; bestD = d - pm[i]; }
      }
      return best;
    };
    let drag: { id: number; startX: number; start: number; startY: number; axis: "" | "x" | "y"; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      drag = { id: e.pointerId, startX: e.clientX, start: target, startY: e.clientY, axis: "", moved: false };
      canvas.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      if (drag && drag.id === e.pointerId) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        // Sideways works too: the way the finger sets off is the way it travels.
        if (!drag.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 6) {
          drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          drag.moved = true;
        }
        if (drag.moved) {
          travelTo(drag.start + (drag.axis === "x" ? dx : dy) / 26);
          firstMove();
        }
        return;
      }
      if (e.pointerType !== "mouse") return;
      const h = hitTest(e.clientX - r.left, e.clientY - r.top);
      if (h !== hover) {
        hover = h;
        canvas.style.cursor = h >= 0 ? "pointer" : "ns-resize";
        dirty = true;
      }
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || drag.id !== e.pointerId) return;
      const wasDrag = drag.moved;
      drag = null;
      if (wasDrag) return;
      const r = canvas.getBoundingClientRect();
      const h = hitTest(e.clientX - r.left, e.clientY - r.top);
      if (h >= 0) {
        travelTo(h);
        setSelected(nodes[h]._id);
        firstMove();
      }
    };
    const onLeave = () => {
      if (hover !== -1) { hover = -1; dirty = true; }
    };
    const onKey = (e: KeyboardEvent) => {
      const f = Math.round(target);
      if (e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "PageDown") travelTo(f - (e.key === "PageDown" ? 10 : 1));
      else if (e.key === "ArrowUp" || e.key === "ArrowRight" || e.key === "PageUp") travelTo(f + (e.key === "PageUp" ? 10 : 1));
      else if (e.key === "End") travelTo(0);
      else if (e.key === "Home") travelTo(N - 1);
      else if (e.key === "Enter" || e.key === " ") setSelected(nodes[clamp(f, 0, N - 1)]._id);
      else return;
      e.preventDefault();
      firstMove();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("keydown", onKey);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      themeWatch.disconnect();
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("keydown", onKey);
      engine.current = null;
    };
  }, [nodes, links, names, N]);

  // The rail: drag or click to jump through time.
  const onRailPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    const t = 1 - clamp((e.clientY - r.top) / r.height, 0, 1);
    engine.current?.travelTo(t * (N - 1));
    setMoved(true);
  };
  const onRailKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key];
    if (step) engine.current?.travelTo(front + step);
    else if (e.key === "Home") engine.current?.travelTo(N - 1);
    else if (e.key === "End") engine.current?.travelTo(0);
    else return;
    e.preventDefault();
    setMoved(true);
  };

  // Search: a one-second pause in typing travels to the best match; no Enter needed. Best is a full name, then a
  // name that starts with what was typed, then any word of it, then anywhere in it.
  const fold = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const matches = (value: string) => {
    const v = fold(value.trim());
    if (!v) return [];
    const rank = (n: LineageNode) => {
      const names = [n.name, shortName(n), ...n.otherNames].map(fold);
      if (names.some((x) => x === v)) return 0;
      if (names.some((x) => x.startsWith(v))) return 1;
      if (names.some((x) => x.split(/[\s-]+/).some((w) => w.startsWith(v)))) return 2;
      if (names.some((x) => x.includes(v))) return 3;
      return 9;
    };
    return nodes
      .map((n, i) => ({ i, r: rank(n) }))
      .filter((m) => m.r < 9)
      .sort((a, b) => a.r - b.r || nodes[a.i].name.length - nodes[b.i].name.length)
      .map((m) => m.i);
  };
  const goTo = (list: number[], k: number) => {
    setHits(list);
    setHit(k);
    if (!list.length) return;
    engine.current?.visit(list[k]);
    setMoved(true);
  };
  const runSearch = (value: string) => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
    if (!value.trim()) return setHits(null);
    goTo(matches(value), 0);
  };
  const onSearchChange = (value: string) => {
    setQuery(value);
    setHits(null);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
    // Wait for a full second without a keystroke, so it never jumps mid-word; one letter waits for Enter.
    if (value.trim().length < 2) return;
    searchTimer.current = setTimeout(() => runSearch(value), 1000);
  };
  const clearSearch = () => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
    setQuery("");
    setHits(null);
  };
  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      if (!query) return;
      e.preventDefault();
      clearSearch();
    } else if (e.key === "Enter") {
      e.preventDefault();
      // Enter right after typing searches at once; on a match already shown it opens that thinker.
      if (searchTimer.current || !hits) runSearch(query);
      else if (hits.length) setSelected(nodes[hits[hit]]._id);
    } else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && hits && hits.length > 1) {
      e.preventDefault();
      goTo(hits, (hit + (e.key === "ArrowDown" ? 1 : hits.length - 1)) % hits.length);
    }
  };
  useEffect(() => () => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
  }, []);
  const found = hits && hits.length ? nodes[hits[hit]] : null;

  const atToday = front === N - 1;
  const oldest = nodes[0];
  const newest = nodes[N - 1];
  if (!frontNode) return null;

  const search = (
    <div role="search" aria-label="Find a thinker" className="relative">
      <label className="flex h-12 max-md:h-11 md:w-[15rem] lg:w-[19rem] items-center gap-2.5 rounded-full border border-zinc-950/10 bg-stone-50/94 pl-4 pr-1.5 text-stone-500 shadow-[0_18px_40px_-22px_rgba(9,9,11,.35),0_2px_6px_rgba(9,9,11,.04)] backdrop-blur-md transition-colors focus-within:border-zinc-950/25 dark:border-stone-100/12 dark:bg-stone-900/92 dark:text-stone-400 dark:focus-within:border-stone-100/30">
        <Search size={17} aria-hidden="true" className="shrink-0" />
        <span className="sr-only">Find a thinker</span>
        <input
          ref={searchBox}
          type="search"
          value={query}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={onSearchKey}
          placeholder="Find a thinker"
          autoComplete="off"
          spellCheck={false}
          aria-describedby="spiral-search-status"
          className="h-11 min-w-0 flex-1 border-0 bg-transparent font-sans text-base text-zinc-950 outline-0 placeholder:text-stone-500 dark:text-stone-100 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              clearSearch();
              searchBox.current?.focus();
            }}
            className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-stone-500 hover:bg-zinc-950/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100"
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </label>
      {/* What the search found, and how to get the next match or open it */}
      <p
        id="spiral-search-status"
        aria-live="polite"
        className={`absolute right-3 top-full mt-2 mb-0 whitespace-nowrap text-right max-md:rounded-full max-md:bg-stone-50/95 max-md:px-3 max-md:py-1 dark:max-md:bg-stone-900/95 max-md:right-0 font-sans text-[12px] text-zinc-600 transition-opacity duration-200 dark:text-stone-400 ${hits ? "opacity-100" : "opacity-0"}`}
      >
        {hits && (found ? (
          <>
            <span className="font-serif text-[14px] italic text-zinc-950 dark:text-stone-100">{found.name}</span>
            {hits.length > 1 ? ` · ${hit + 1} of ${hits.length}${isMobile ? "" : ", ↓ for the next"}` : ""}{isMobile ? "" : " · Enter to read"}
          </>
        ) : (
          <>No thinker matches &ldquo;{query.trim()}&rdquo;</>
        ))}
      </p>
    </div>
  );

  return (
    <div className="relative h-page overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        tabIndex={0}
        aria-label={`A spiral of ${N} thinkers in order of birth, from ${shortName(oldest)} at the centre to ${shortName(newest)} at the rim. Use the arrow keys to travel through time and Enter to read about the thinker in front.`}
        className="absolute inset-0 size-full touch-none cursor-ns-resize focus-visible:outline-none"
      />

      {/* Title and how to travel */}
      <div className="pointer-events-none absolute left-[clamp(1.25rem,3vw,2.75rem)] top-[clamp(1rem,3vh,2.5rem)] max-w-[22rem]">
        <h1 className="m-0 font-serif font-medium text-[clamp(1.6rem,2.6vw,2.4rem)] leading-[1.05] tracking-[-0.015em] text-zinc-950 dark:text-stone-100">
          Walk back to {shortName(oldest)}
        </h1>
        <div className="mt-2 grid items-start">
        {/* On phones "Back to today" takes the intro's place, so the intro yields whenever it shows,
            not only once you have scrolled: a link straight to a thinker shows both at once.
            It goes at once rather than fading, or the two overlap during the fade. */}
        <p
          className={`[grid-area:1/1] m-0 font-serif italic text-[clamp(0.95rem,1.1vw,1.1rem)] leading-snug text-zinc-600 dark:text-stone-400 transition-opacity duration-700 ${moved ? "opacity-0" : "opacity-100"} ${atToday ? "" : "max-md:invisible"} ${map.status === "off" ? "" : "max-md:hidden"}`}
        >
          <span className="touch:hidden">Scroll</span><span className="hidden touch:inline">Swipe</span> to travel back through all {N} thinkers, newest first. Choose anyone to read about them.
        </p>
        {!atToday && (
          <button
            type="button"
            onClick={() => engine.current?.travelTo(N - 1)}
            className="md:hidden [grid-area:1/1] justify-self-start pointer-events-auto h-11 px-4 rounded-full border border-zinc-950/12 dark:border-stone-100/14 bg-stone-50/85 dark:bg-stone-900/85 font-sans text-[13px] text-zinc-800 dark:text-stone-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
          >
            Back to today
          </button>
        )}
        </div>
        <div className="mt-3 flex flex-col items-start gap-2">
          <div className="flex w-[calc(100vw-2.5rem)] max-w-[22rem] items-center gap-2 md:w-auto">
            <MyMapButton map={map} className="pointer-events-auto h-11 shrink-0 px-4 text-[13px]" />
            {isMobile && <div className="pointer-events-auto min-w-0 flex-1">{search}</div>}
          </div>
          <MyMapStatus map={map} className="pointer-events-auto" />
        </div>
      </div>

      {/* Find a thinker, and the way back to the present */}
      <div className="absolute right-[clamp(1rem,2.5vw,2.25rem)] top-[clamp(1rem,3vh,2.25rem)] flex flex-col-reverse items-end gap-9 max-md:hidden lg:flex-row lg:items-center lg:gap-2">
        {!atToday && (
          <button
            type="button"
            onClick={() => engine.current?.travelTo(N - 1)}
            className="h-11 px-4 rounded-full border border-zinc-950/12 dark:border-stone-100/14 bg-stone-50/85 dark:bg-stone-900/85 backdrop-blur-sm font-sans text-[13px] text-zinc-800 dark:text-stone-200 cursor-pointer transition-colors duration-200 hover:bg-white dark:hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400 animate-fade-in"
          >
            Back to today
          </button>
        )}
        {!isMobile && search}
      </div>

      {/* The thinker in front */}
      {!(isMobile && selectedNode) && (
        <section
          className="pointer-events-none absolute isolate left-[clamp(1.25rem,3vw,2.75rem)] bottom-[clamp(1rem,4vh,2.75rem)] right-16 md:right-auto md:max-w-[25rem]"
        >
          {/* A wash of paper behind the caption, so passing thinkers never run through the text */}
          <div aria-hidden="true" className="pointer-events-none absolute -inset-x-16 -inset-y-12 -z-10 bg-[radial-gradient(closest-side,var(--color-stone-50)_55%,transparent)] dark:bg-[radial-gradient(closest-side,var(--color-stone-950)_55%,transparent)] opacity-90" />
          <p key={period} className="animate-fade-in mt-0 mb-2 font-serif italic text-[clamp(1rem,1.2vw,1.2rem)] text-zinc-600 dark:text-stone-400">
            {PERIODS[period].name}
          </p>
          <div className="font-serif font-medium text-[clamp(3.25rem,7vw,6rem)] leading-[0.9] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 [font-variant-numeric:oldstyle-nums]" aria-hidden="true">
            <span ref={yearRef}>{yearLabel(frontNode.birthYear)}</span>
          </div>
          <h2 aria-live="polite" className="mt-3 mb-0 font-serif italic font-medium text-[clamp(1.35rem,1.8vw,1.7rem)] leading-tight text-zinc-950 dark:text-stone-100">
            {shortName(frontNode)}
          </h2>
          <p className="mt-1 mb-0 font-sans text-[12.5px] tracking-[0.04em] text-zinc-600 dark:text-stone-400">
            {lifeLabel(frontNode.birthYear, frontNode.deathYear, frontNode.circa)}{frontNode.coreBranch ? `, ${frontNode.coreBranch}` : ""}
          </p>
          {frontTies.by + frontTies.of > 0 && (
            <p className="mt-1 mb-0 font-sans text-[12.5px] tracking-[0.04em] text-zinc-600 dark:text-stone-400 [font-variant-numeric:tabular-nums]">
              Shaped by {frontTies.by} · Shaped {frontTies.of}
            </p>
          )}
          {frontNode.hookQuote && (
            <blockquote className="mt-3 mb-0 mx-0 font-serif italic text-[clamp(1rem,1.15vw,1.15rem)] leading-[1.4] text-zinc-800 dark:text-stone-300 line-clamp-3 max-md:line-clamp-2 max-w-[34ch]">
              &ldquo;{frontNode.hookQuote}&rdquo;
            </blockquote>
          )}
          <button
            type="button"
            onClick={() => setSelected(frontNode._id)}
            className="pointer-events-auto mt-4 inline-flex items-center h-11 px-5 md:px-6 rounded-full bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.16em] md:tracking-[0.22em] uppercase cursor-pointer transition-opacity duration-200 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
          >
            Read about {lastName(frontNode)}
          </button>
        </section>
      )}

      {/* The rail: today at the top, the oldest thinker at the bottom */}
      {!(selectedNode && !isMobile) && (
        <div className="absolute right-[clamp(0.5rem,2vw,2rem)] top-[58%] bottom-[4%] md:top-[18%] md:bottom-[14%] w-11 flex flex-col items-center">
          <span className="font-sans text-[11px] text-zinc-600 dark:text-stone-400 mb-2 whitespace-nowrap">{yearLabel(newest.birthYear)}</span>
          <div
            ref={railRef}
            role="slider"
            tabIndex={0}
            aria-label="Travel through time"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={N - 1}
            aria-valuenow={front}
            onPointerDown={onRailPointer}
            onPointerMove={onRailPointer}
            onKeyDown={onRailKey}
            className="relative flex-1 w-11 cursor-pointer touch-none rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
          >
            <div className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-zinc-950/15 dark:bg-stone-100/15" />
            {/* The periods: a tick where each begins and its name beside its stretch of the rail */}
            {PERIODS.map((p, k) => {
              const start = periodStarts[k], end = (periodStarts[k + 1] ?? N) - 1;
              if (start >= N || end < start) return null;
              const at = (i: number) => (N > 1 ? (1 - i / (N - 1)) * 100 : 0);
              const current = k === period;
              return (
                <div key={p.name} aria-hidden="true">
                  {k > 0 && (
                    <div className="absolute left-1/2 h-px w-3 -translate-x-1/2 bg-zinc-950/35 dark:bg-stone-100/35" style={{ top: `${at(start - 0.5)}%` }} />
                  )}
                  <span
                    className={`absolute right-full mr-1 -translate-y-1/2 whitespace-nowrap font-serif italic text-[13px] transition-colors duration-300 max-md:hidden ${current ? "text-zinc-950 dark:text-stone-100" : "text-zinc-500 dark:text-stone-500"}`}
                    style={{ top: `${(at(start) + at(end)) / 2}%` }}
                  >
                    {p.short}
                  </span>
                </div>
              );
            })}
            <div ref={railThumbRef} className="absolute left-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-950 dark:bg-stone-100" style={{ top: "0%" }} />
          </div>
          <span className="font-sans text-[11px] text-zinc-600 dark:text-stone-400 mt-2 whitespace-nowrap">{yearLabel(oldest.birthYear)}</span>
        </div>
      )}

      {/* The same thinkers as a plain list, for screen readers and search engines */}
      <ol className="sr-only">
        {nodes.map((n) => (
          <li key={n._id}>
            <a href={`/philosophers/${n.slug}`}>{n.name}, born {yearLabel(n.birthYear)}</a>
          </li>
        ))}
      </ol>

      <MapPanel
        open={selectedNode ? { kind: "thinker", id: selectedNode._id } : null}
        mapKind="thinker"
        nodes={nodes}
        schools={schools}
        onClose={() => setSelected(null)}
        onOpen={(id) => {
          const i = nodes.findIndex((n) => n._id === id);
          if (i >= 0) engine.current?.travelTo(i);
          setSelected(id);
        }}
      />
    </div>
  );
}
