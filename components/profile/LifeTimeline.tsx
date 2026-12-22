"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Circa } from "@/db/schema";
import Thumb from "@/components/layout/Thumb";

/* "Life and times" on the thinker page: every contemporary in the archive drawn as a line from birth to death,
 * packed together a few to a row, with their face where their life begins. Picking a moment in the thinker's
 * life (birth, a work, death) drops a line through that year and brings forward whoever was alive then. */

export type LifeSpan = { slug: string; name: string; label: string; avatarUrl: string; birth: number; death: number; circa: Circa };
type Ev = { year: number; label: string };

const fmtYear = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
const life = (p: Pick<LifeSpan, "birth" | "death" | "circa">) => `${p.circa ? "c. " : ""}${fmtYear(p.birth)} – ${p.circa === "both" ? "c. " : ""}${fmtYear(p.death)}`;
/** "aged 20", or "about 20" when the birth is a guess. */
const aged = (p: Pick<LifeSpan, "birth" | "circa">, y: number) => `${p.circa ? "about " : ""}${y - p.birth}`;
const years = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

function Face({ p, size }: { p: Pick<LifeSpan, "name" | "avatarUrl">; size: number }) {
  return (
    <span className="face" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      {p.avatarUrl ? <Thumb src={p.avatarUrl} alt="" px={size} /> : p.name.charAt(0)}
    </span>
  );
}

export default function LifeTimeline({ self, call, peers, events, allBC }: { self: LifeSpan; call: string; peers: LifeSpan[]; events: Ev[]; allBC: boolean }) {
  // Open on the first work, which says more than the year of birth.
  const [k, setK] = useState(events.length > 2 ? 1 : 0);
  const ev = events[k];
  const y = ev.year;
  const box = useRef<HTMLDivElement>(null);

  // The scale frames this life with some years either side; longer lives run off its edges and fade.
  const pad = Math.max(30, Math.round((self.death - self.birth) * 0.5));
  const Y0 = Math.floor((self.birth - pad) / 10) * 10;
  const Y1 = Math.ceil((self.death + pad) / 10) * 10;
  const span = Y1 - Y0;
  const step = span <= 120 ? 10 : span <= 240 ? 20 : span <= 600 ? 50 : 100;
  const X = (v: number) => ((v - Y0) / span) * 100;
  const ticks: number[] = [];
  for (let t = Math.ceil(Y0 / step) * step; t <= Y1; t += step) ticks.push(t);
  const tickLabel = (t: number) => (allBC ? `${Math.abs(t)}` : Y0 >= 0 ? `${t}` : fmtYear(t));

  // On phones the chart scrolls inside its box: keep the chosen year in view.
  const x = X(y);
  useEffect(() => {
    const el = box.current;
    const river = el?.firstElementChild as HTMLElement | null;
    if (!el || !river || el.scrollWidth <= el.clientWidth) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: river.offsetLeft + (river.offsetWidth * x) / 100 - el.clientWidth / 2, behavior: reduce ? "auto" : "smooth" });
  }, [x]);

  const kicker = k === 0 ? `${call} is born` : k === events.length - 1 ? `${call} dies, aged ${aged(self, y)}` : `${call} is ${aged(self, y)}`;
  const alive = peers.filter((p) => p.birth <= y && p.death >= y).length;

  if (!peers.length) {
    return (
      <>
        <span className="eyebrow">Life and times</span>
        <h2 id="h-life" className="lt-h">Who was alive alongside {call}</h2>
        <p className="tl-empty">No one else in the archive was alive at the same time as {call}.</p>
      </>
    );
  }

  // Pack the lives into rows: each one goes in the first row where it starts after the last one there ends.
  // A short life still takes enough room for its face and name.
  const MIN = 13;
  const ends: number[] = [];
  const bars = [...peers, self]
    .sort((a, b) => a.birth - b.birth)
    .map((p) => {
      const l = X(Math.max(p.birth, Y0));
      const r = X(Math.min(p.death, Y1));
      let row = ends.findIndex((end) => l >= end + 0.8);
      if (row < 0) row = ends.push(0) - 1;
      ends[row] = Math.max(r, l + MIN);
      const on = p.birth <= y && p.death >= y;
      const status = on
        ? y === p.birth ? "born this year" : y === p.death ? "dies this year" : `aged ${aged(p, y)}`
        : p.death < y ? `died ${years(y - p.death)} before` : `born ${years(p.birth - y)} later`;
      return { p, l, w: r - l, row, on, status, self: p.slug === self.slug, clip: p.birth < Y0, clipr: p.death > Y1 };
    });

  return (
    <div className="lt">
      <div className="lt-head">
        <div>
          <span className="eyebrow">Life and times</span>
          <h2 id="h-life">Lives side by side</h2>
        </div>
        <p className="lt-intro">
          Everyone in the archive who shared some years with {call}, each life drawn from birth to death. Choose a moment
          to see who was alive then.{allBC ? " All dates BC." : ""}
        </p>
      </div>

      <ol className="lt-events" aria-label={`Moments in ${call}’s life`}>
        {events.map((e, i) => (
          <li key={i}>
            <button type="button" aria-pressed={i === k} onClick={() => setK(i)}>
              <b>{allBC ? Math.abs(e.year) : fmtYear(e.year)}</b>
              <span>{e.label}</span>
            </button>
          </li>
        ))}
      </ol>

      <p className="lt-now" aria-live="polite">
        <span>{fmtYear(y)} · {kicker}</span> {alive} of the {peers.length} others {alive === 1 ? "was" : "were"} alive.
      </p>

      <div className="lt-scroll" ref={box}>
        <div className="lt-river" style={{ "--x": `${X(y)}%`, height: ends.length * 50 } as React.CSSProperties}>
          {ticks.map((t) => <i key={t} className="lt-grid" style={{ left: `${X(t)}%` }} aria-hidden="true" />)}
          <ul aria-label="Contemporaries">
            {bars.map(({ p, l, w, row, on, status, self: me, clip, clipr }) => (
              <li key={p.slug} className={`${on ? "on" : ""}${me ? " me" : ""}`} style={{ left: `${l}%`, width: `${Math.max(w, MIN)}%`, top: row * 50 }}>
                <Link
                  href={`/philosophers/${p.slug}`}
                  className={`lt-life${clip ? " clip" : ""}${clipr ? " clipr" : ""}`}
                  aria-current={me ? "page" : undefined}
                >
                  <Face p={p} size={40} />
                  <b>{p.label}</b>
                  <small>{on ? (y === p.birth ? "born" : y === p.death ? "dies" : `${p.circa ? "c. " : ""}${y - p.birth}`) : life(p)}</small>
                  <span className="sr-only">, {life(p)}, {status} in {fmtYear(y)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <i className="lt-cursor" aria-hidden="true" />
        </div>
        <div className="lt-axis" aria-hidden="true">
          {ticks.map((t) => <span key={t} style={{ left: `${X(t)}%` }}>{tickLabel(t)}</span>)}
          <b style={{ left: `${X(y)}%` }}>{allBC ? Math.abs(y) : fmtYear(y)}</b>
        </div>
      </div>
    </div>
  );
}
