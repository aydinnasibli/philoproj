"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Side rail that sticks while the article scrolls. When the rail is taller than the window it sticks by its
 * bottom edge instead (negative top), so its last card is still reachable.
 */
export default function StickyRail({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => { el.style.top = `${Math.min(32, window.innerHeight - el.offsetHeight - 32)}px`; };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => { ro.disconnect(); window.removeEventListener("resize", update); };
  }, []);

  return <aside ref={ref} aria-label={label} className={className}>{children}</aside>;
}
