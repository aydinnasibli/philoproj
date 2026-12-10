"use client";

import { useRef, useState, type ReactNode } from "react";

/* Life / Ideas / Works / Read the original on the thinker page (design-mockups/r6-hero-1.html): an ARIA tab set
 * with arrow-key, Home and End movement. Panels are rendered on the server and only shown or hidden here. */

export type ThinkerTab = { id: string; label: string; count?: number; content: ReactNode };

export default function ThinkerTabs({ tabs, label }: { tabs: ThinkerTab[]; label: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = tabs.length;
    const j = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
    if (j < 0) return;
    e.preventDefault();
    setActive(tabs[j].id);
    refs.current[j]?.focus();
  };

  return (
    <div>
      <div className="tabs" role="tablist" aria-label={label}>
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
            onClick={() => setActive(t.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
            {t.count ? <small aria-hidden="true">{t.count}</small> : null}
          </button>
        ))}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} tabIndex={0} hidden={t.id !== active}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
