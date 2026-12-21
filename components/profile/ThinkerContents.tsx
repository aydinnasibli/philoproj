"use client";

import { useEffect, useState } from "react";

/* The contents list beside the thinker's entry (Life, Ideas, Works). It marks the section being read and
 * jumps to a section when chosen. */

export type EntryLink = { id: string; label: string; count?: number };

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export default function ThinkerContents({ links, label }: { links: EntryLink[]; label: string }) {
  const [current, setCurrent] = useState(links[0]?.id);

  useEffect(() => {
    const els = links.map((l) => document.getElementById(l.id)).filter((el): el is HTMLElement => !!el);
    // The section whose top has passed the upper third of the window is the one being read.
    const pick = () => {
      const line = window.innerHeight * 0.33;
      let id = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) id = el.id;
      setCurrent(id);
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => { window.removeEventListener("scroll", pick); window.removeEventListener("resize", pick); };
  }, [links]);

  return (
    <nav className="toc" aria-label={label}>
      <p className="toc-h">Contents</p>
      <ol>
        {links.map((l, i) => (
          <li key={l.id}>
            <a
              href={`#${l.id}`}
              aria-current={l.id === current ? "location" : undefined}
              onClick={(e) => {
                const el = document.getElementById(l.id);
                if (!el) return;
                e.preventDefault();
                const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
                history.replaceState(null, "", `#${l.id}`);
              }}
            >
              <span className="n" aria-hidden="true">{ROMAN[i] ?? i + 1}</span>
              {l.label}
              {l.count ? <small aria-hidden="true">{l.count}</small> : null}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
