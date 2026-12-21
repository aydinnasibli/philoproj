"use client";

import { useEffect, useState, type ReactNode } from "react";

/* The left-hand page of a school's book (wide screens): it stays put while the text scrolls and shows the plate
 * of the section being read. The first plate belongs to the opening, the rest to `sectionIds` in order. */

export default function PlateStage({ plates, sectionIds }: { plates: ReactNode[]; sectionIds: string[] }) {
  const [active, setActive] = useState(0);
  // Plates sit on top of each other, so lazy loading would fetch every portrait at once: draw them as they come up.
  const [reached, setReached] = useState(0);

  useEffect(() => {
    const els = sectionIds.map((id) => document.getElementById(id));
    const pick = () => {
      const line = window.innerHeight * 0.35;
      let at = 0;
      els.forEach((el, i) => { if (el && el.getBoundingClientRect().top <= line) at = i + 1; });
      setActive(at);
      setReached((r) => Math.max(r, at + 1));
    };
    pick();
    window.addEventListener("scroll", pick, { passive: true });
    window.addEventListener("resize", pick);
    return () => { window.removeEventListener("scroll", pick); window.removeEventListener("resize", pick); };
  }, [sectionIds]);

  return (
    <div className="hidden lg:block sticky top-0 h-dvh overflow-hidden bg-[#eae7e0] dark:bg-stone-800">
      {plates.map((plate, i) =>
        i <= reached ? (
          <div
            key={i}
            inert={i !== active}
            className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${i === active ? "opacity-100" : "opacity-0"}`}
          >
            {plate}
          </div>
        ) : null,
      )}
    </div>
  );
}
