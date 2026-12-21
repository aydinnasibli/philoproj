"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

/* "Life and times" on the thinker page: pick a moment in the thinker's life (birth, a work, death) and every
 * contemporary in the archive is lined up at that year, with their age then, or how long before they died or
 * after they were born. */

export type LifeSpan = { slug: string; name: string; label: string; avatarUrl: string; birth: number; death: number };
type Ev = { year: number; label: string };

const fmtYear = (y: number) => (y < 0 ? `${-y} BC` : `${y}`);
const life = (b: number, d: number) => `${fmtYear(b)} – ${fmtYear(d)}`;
const years = (n: number) => `${n} year${n === 1 ? "" : "s"}`;

function Face({ p, size }: { p: Pick<LifeSpan, "name" | "avatarUrl">; size: number }) {
  return (
    <span className="face" style={{ width: size, height: size, fontSize: Math.round(size * 0.42) }}>
      {p.avatarUrl ? <Image src={p.avatarUrl} alt="" fill sizes={`${size}px`} /> : p.name.charAt(0)}
    </span>
  );
}

export default function LifeTimeline({ self, call, peers, events, allBC }: { self: LifeSpan; call: string; peers: LifeSpan[]; events: Ev[]; allBC: boolean }) {
  // Open on the first work, which says more than the year of birth.
  const [k, setK] = useState(events.length > 2 ? 1 : 0);
  const ev = events[k];
  const y = ev.year;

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

  const age = y - self.birth;
  const kicker = k === 0 ? `${call} is born` : k === events.length - 1 ? `${call} dies, aged ${age}` : `${call} is ${age}`;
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

  return (
    <div className="lt">
      <div className="lt-side">
        <span className="eyebrow">Life and times</span>
        <h2 id="h-life">{call}’s world, moment by moment</h2>
        <p className="lt-intro">
          Choose a moment in {call}’s life to see who else was alive, and how old they were.{allBC ? " All dates BC." : ""}
        </p>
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
      </div>

      <div className="lt-main">
        <div className="lt-now" aria-live="polite">
          <p className="lt-kicker">
            <Face p={self} size={40} />
            <span>{fmtYear(y)} · {kicker}</span>
          </p>
          <h3 key={k}>{ev.label}</h3>
          <p className="lt-count">{alive} of the {peers.length} thinkers below {alive === 1 ? "was" : "were"} alive that year.</p>
        </div>

        <div className="lt-chart" style={{ "--x": X(y) / 100 } as React.CSSProperties}>
          <i className="lt-cursor" aria-hidden="true" />
          <ul aria-label="Contemporaries">
            {peers.map((p) => {
              const on = p.birth <= y && p.death >= y;
              const status = on
                ? y === p.birth ? "born this year" : y === p.death ? "dies this year" : `aged ${y - p.birth}`
                : p.death < y ? `died ${years(y - p.death)} before` : `born ${years(p.birth - y)} later`;
              return (
                <li key={p.slug} className={on ? "on" : undefined}>
                  <Link className="lt-name" href={`/philosophers/${p.slug}`}>
                    <Face p={p} size={28} />
                    <span>
                      <b>{p.label}</b>
                      <small>{life(p.birth, p.death)}</small>
                    </span>
                  </Link>
                  <div className="lt-track" aria-hidden="true">
                    <span
                      className={`lt-bar${p.birth < Y0 ? " clip" : ""}${p.death > Y1 ? " clipr" : ""}`}
                      style={{ left: `${X(Math.max(p.birth, Y0))}%`, width: `${X(Math.min(p.death, Y1)) - X(Math.max(p.birth, Y0))}%` }}
                    />
                  </div>
                  <span className="lt-status">{status}</span>
                </li>
              );
            })}
          </ul>
          <div className="lt-axis" aria-hidden="true">
            <span />
            <div className="lt-track">
              {ticks.map((t) => <span key={t} style={{ left: `${X(t)}%` }}>{tickLabel(t)}</span>)}
            </div>
            <span />
          </div>
        </div>
      </div>
    </div>
  );
}
