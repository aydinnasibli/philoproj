"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

/* Life / Ideas / Works on the thinker page: an ARIA tab set
 * with arrow-key, Home and End movement. Panels are rendered on the server and only shown or hidden here. */

export type ThinkerTab = { id: string; label: string; count?: number; content: ReactNode };

export default function ThinkerTabs({ tabs, label }: { tabs: ThinkerTab[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const [ink, setInk] = useState<{ left: number; width: number } | null>(null);
  // The panel fades in only after a switch, not on the first paint of the page.
  const [moved, setMoved] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current[tabs.findIndex((t) => t.id === active)];
      if (el) setInk({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    // Watch the tabs themselves: their size changes with the font and breakpoint even when the list's does not.
    const ro = new ResizeObserver(measure);
    refs.current.forEach((el) => el && ro.observe(el));
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [active, tabs]);

  const pick = (id: string) => { if (id !== active) { setActive(id); setMoved(true); } };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    const j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    pick(tabs[j].id);
    refs.current[j]?.focus();
  };

  return (
    <div>
      <div className={`tabs${ink ? " has-ink" : ""}`} role="tablist" aria-label={label}>
        {tabs.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            className="tab"
            role="tab"
            id={`tab-${t.id}`}
            aria-controls={`panel-${t.id}`}
            aria-selected={t.id === active}
            tabIndex={t.id === active ? 0 : -1}
            onClick={() => pick(t.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
            {t.count ? <small aria-hidden="true">{t.count}</small> : null}
          </button>
        ))}
        {ink && <span className="tab-ink" aria-hidden="true" style={{ transform: `translateX(${ink.left}px)`, width: ink.width }} />}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" className={moved ? "in" : undefined} id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} tabIndex={0} hidden={t.id !== active}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
