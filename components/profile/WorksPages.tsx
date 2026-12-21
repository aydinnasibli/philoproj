"use client";

import { useState, type ReactNode } from "react";

/* The Works section of the thinker page: each work as its title page. The chosen one is shown large beside
 * its summary; the small title pages below switch between them. Every summary stays in the page for search
 * engines and readers without scripts, only the chosen one is shown. */

export type WorkPage = { title: string; year: string; detail: ReactNode };

export default function WorksPages({ works, author }: { works: WorkPage[]; author: string }) {
  const [i, setI] = useState(0);
  const [moved, setMoved] = useState(false);
  const cur = works[i];

  return (
    <div className="wp">
      <div className="wp-cover" aria-hidden="true">
        <div key={i} className={moved ? "in" : undefined}>
          <span className="wp-by">{author}</span>
          <span className="wp-title">{cur.title}</span>
          <i />
          <span className="wp-year">{cur.year}</span>
        </div>
      </div>
      <div className="wp-main">
        {works.map((w, k) => (
          <div key={w.title} className={`wp-detail${moved ? " in" : ""}`} hidden={k !== i}>
            <h3>{w.title}{w.year && <span>{w.year}</span>}</h3>
            {w.detail}
          </div>
        ))}
        {works.length > 1 && (
          <ol className="wp-picks" aria-label="Choose a work">
            {works.map((w, k) => (
              <li key={w.title}>
                <button type="button" aria-pressed={k === i} onClick={() => { setI(k); setMoved(true); }}>
                  <span>{w.title}</span>
                  <small>{w.year}</small>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
