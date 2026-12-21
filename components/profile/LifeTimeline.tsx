"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

/* "Life and times" on the thinker page: everyone in the archive
 * who was alive at the same time, as bars on one scale of years, with the thinker's own life and events under
 * them. Events are set in up to three lanes so their labels never collide (wide screens); pointing at one
 * lines it up across every life. */

export type LifeSpan = { slug: string; name: string; label: string; avatarUrl: string; birth: number; death: number };
type Ev = { year: number; label: string };
type Spot = { lane: number; a: number; b: number; r: boolean; x: number };

const fmtYear = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
const life = (b: number, d: number) => `${Math.abs(b)} ${b < 0 ? "BC" : "AD"} — ${Math.abs(d)} ${d < 0 ? "BC" : "AD"}`;

function Face({ p, size }: { p: Pick<LifeSpan, "name" | "avatarUrl">; size: number }) {
  return (
    <span className="face" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      {p.avatarUrl ? <Image src={p.avatarUrl} alt="" fill sizes={`${size}px`} /> : p.name.charAt(0)}
    </span>
  );
}

export default function LifeTimeline({ self, call, peers, events }: { self: LifeSpan; call: string; peers: LifeSpan[]; events: Ev[] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const evsRef = useRef<HTMLOListElement>(null);
  const [on, setOn] = useState<number | null>(null);
  const [spots, setSpots] = useState<Spot[] | null>(null);
  const [laneH, setLaneH] = useState<number | null>(null);
  // The event guides run from the top of the chart down to the event labels.
  const [guideBottom, setGuideBottom] = useState(0);

  const Y0 = Math.floor((self.birth - 40) / 10) * 10;
  const Y1 = Math.ceil((self.death + 25) / 10) * 10;
  const step = Y1 - Y0 <= 200 ? 10 : Y1 - Y0 <= 400 ? 20 : 50;
  const X = (y: number) => ((y - Y0) / (Y1 - Y0)) * 100;
  const allBC = Y1 <= 0;
  const allAD = Y0 >= 0;
  const tickLabel = (y: number) => (allBC ? Math.abs(y) : allAD ? y : fmtYear(y));
  const ticks: number[] = [];
  for (let y = Y0; y <= Y1; y += step) ticks.push(y);

  // Notes beside the bars, and event labels in lanes.
  const place = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll<HTMLElement>(".bar-note").forEach((n) => {
      const tr = n.parentElement!.getBoundingClientRect();
      const a = Number(n.dataset.a), b = Number(n.dataset.b), w = n.offsetWidth + 10;
      n.style.left = n.style.right = n.style.top = "";
      if ((tr.width * (100 - b)) / 100 >= w) n.style.left = `calc(${b}% + 10px)`;
      else if ((tr.width * a) / 100 >= w) n.style.right = `calc(${100 - a}% + 10px)`;
      else { n.style.left = `calc(${a}% + 10px)`; n.style.top = "calc(50% - 15px)"; }
    });
    const box = evsRef.current;
    if (!box) return;
    if (window.matchMedia("(max-width: 1100px)").matches) {
      setSpots(null);
      setLaneH(null);
      box.classList.remove("stacked");
      setGuideBottom(box.offsetHeight);
      return;
    }
    // Set directly, not through state, so the labels are measured at their one-line width every time.
    box.classList.remove("stacked");
    const W = box.clientWidth, LANE = 46, GAP = 4;
    const evs = [...box.querySelectorAll<HTMLElement>(".ev")].map((el) => ({ x: (X(events[Number(el.dataset.ev)].year) / 100) * W, w: el.offsetWidth }));
    const cur: Spot[] = [];
    const ok = (e: { x: number }, lane: number, a: number, b: number) => {
      if (a < 0 || b > W + 30) return false;
      for (const p of cur) {
        if (p.lane === lane && !(b + GAP <= p.a || a >= p.b + GAP)) return false;
        if (p.lane < lane && e.x > p.a - 4 && e.x < p.b + 4) return false;
        if (p.lane > lane && p.x > a - 4 && p.x < b + 4) return false;
      }
      return true;
    };
    const cost = () => Math.max(...cur.map((p) => p.lane)) * 100 + cur.reduce((n, p) => n + p.lane * 3 + (p.r ? 1 : 0), 0);
    // Fewest lanes first; the step budget keeps a crowded life from freezing the page.
    let best: { c: number; list: Spot[] } | null = null;
    for (let lanes = 3; lanes <= 5 && !best; lanes++) {
      let steps = 0;
      const dfs = (i: number) => {
        if (++steps > 40000) return;
        if (i === evs.length) {
          const c = cost();
          if (!best || c < best.c) best = { c, list: cur.map((p) => ({ ...p })) };
          return;
        }
        const e = evs[i];
        for (let lane = 0; lane < lanes; lane++) for (const r of [false, true]) {
          const a = r ? e.x - e.w : e.x, b = r ? e.x : e.x + e.w;
          if (ok(e, lane, a, b)) { cur.push({ lane, a, b, r, x: e.x }); dfs(i + 1); cur.pop(); }
        }
      };
      dfs(0);
    }
    const found = best as { c: number; list: Spot[] } | null;
    // Too crowded to label on the scale without collisions: list the events instead, as on tablets.
    if (!found) {
      setSpots(null);
      setLaneH(null);
      box.classList.add("stacked");
      box.style.height = "";
      setGuideBottom(box.offsetHeight);
      return;
    }
    const list = found.list;
    const h = (Math.max(0, ...list.map((p) => p.lane)) + 1) * LANE + 14;
    setSpots(list);
    setLaneH(h);
    setGuideBottom(h);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- X depends only on the years, fixed per page
  }, [events]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    schedule();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    document.fonts?.ready.then(schedule);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [place]);

  const light = (i: number | null) => setOn(i);

  if (!peers.length) {
    return <p className="tl-empty">No one else in the archive was alive at the same time as {call}.</p>;
  }

  return (
    <div className="tl" ref={rootRef}>
      <div className="tl-row tl-axis" aria-hidden="true">
        <span className="tl-name">Years{allBC ? " BC" : allAD && Y0 < 1000 ? " AD" : ""}</span>
        <div className="tl-track">
          {ticks.map((y) => (
            <i key={y} className={`tick${y % (step * 4) === 0 ? " major" : ""}${y % (step * 2) === 0 ? " half" : ""}`} style={{ left: `${X(y)}%` }}>
              <span>{tickLabel(y)}</span>
            </i>
          ))}
        </div>
      </div>

      <div className="tl-overlay" aria-hidden="true">
        <div className="band" style={{ left: `${X(self.birth)}%`, width: `${X(self.death) - X(self.birth)}%` }} />
        {events.map((e, i) => (
          <div key={i} className={`guide${on === i ? " on" : ""}`} style={{ left: `${X(e.year)}%`, bottom: guideBottom }} />
        ))}
      </div>

      <ul aria-label="Contemporaries" className="list-none m-0 p-0">
        {peers.map((p) => {
          const a = Math.max(p.birth, Y0), b = Math.min(p.death, Y1);
          const ovA = Math.max(p.birth, self.birth), ovB = Math.min(p.death, self.death), yrs = ovB - ovA;
          const w = X(b) - X(a);
          const note = yrs > 0 ? `${yrs} years with ${call}` : p.death === self.birth ? `died the year ${call} was born` : `born the year ${call} died`;
          return (
            <li key={p.slug} className="tl-row">
              <Link className="tl-name" href={`/philosophers/${p.slug}`}>
                <Face p={p} size={30} />
                <span>
                  <b>{p.label}</b>
                  <small>{life(p.birth, p.death)}</small>
                  <small className="tl-note">{note}</small>
                </span>
              </Link>
              <div className="tl-track">
                <span className={`bar${p.birth < Y0 ? " clip" : ""}${p.death > Y1 ? " clipr" : ""}`} style={{ left: `${X(a)}%`, width: `${w}%` }}>
                  {yrs > 0 && <i className="ov" style={{ left: `${((X(ovA) - X(a)) / w) * 100}%`, width: `${((X(ovB) - X(ovA)) / w) * 100}%` }} />}
                </span>
                <span className="bar-note" data-a={X(a)} data-b={X(b)}>{note}</span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="tl-row self">
        <span className="tl-name">
          <Face p={self} size={36} />
          <span><b>{self.label}</b><small>{life(self.birth, self.death)}</small></span>
        </span>
        <div className="tl-track">
          <span className="bar" style={{ left: `${X(self.birth)}%`, width: `${X(self.death) - X(self.birth)}%` }} />
          {events.map((e, i) => <span key={i} className={`mark${on === i ? " on" : ""}`} style={{ left: `${X(e.year)}%` }} aria-hidden="true" />)}
        </div>
      </div>

      <div className="tl-row evrow">
        <span />
        <ol ref={evsRef} className="tl-events" aria-label={`Events in ${call}’s life`} style={laneH ? { height: laneH } : undefined}>
          {events.map((e, i) => {
            const s = spots?.[i];
            return (
              <li
                key={i}
                data-ev={i}
                tabIndex={0}
                className={`ev${s?.r ? " r" : ""}${on === i ? " on" : ""}`}
                style={s ? { left: s.a, top: s.lane * 46 + 8 } : undefined}
                onMouseEnter={() => light(i)}
                onMouseLeave={() => light(null)}
                onFocus={() => light(i)}
                onBlur={() => light(null)}
              >
                <b>{fmtYear(e.year)}</b>
                <span>{e.label}</span>
              </li>
            );
          })}
          {spots?.map((s, i) => <i key={`l${i}`} className="leader" style={{ left: s.x, top: -6, height: s.lane * 46 + 14 }} />)}
        </ol>
      </div>
    </div>
  );
}
