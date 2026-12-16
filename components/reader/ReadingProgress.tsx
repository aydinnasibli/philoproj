"use client";

import { useEffect, useRef } from "react";
import { readPlace, savePlace } from "./reading-place";

/**
 * On a chapter page: a thin bar showing how far through the chapter the reader is, and the
 * reader's place saved as they go, so "Continue reading" can bring them back. Arriving with
 * #continue scrolls back to where they stopped.
 */
export default function ReadingProgress({
  thinker,
  text,
  position,
  title,
}: {
  thinker: string;
  text: string;
  position: number;
  title: string;
}) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const doc = document.documentElement;
    const fraction = () => {
      const max = doc.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 1;
    };

    if (window.location.hash === "#continue") {
      const saved = readPlace(thinker, text);
      if (saved?.position === position && saved.progress > 0.02) {
        window.scrollTo({ top: saved.progress * (doc.scrollHeight - window.innerHeight), behavior: "instant" });
      }
      history.replaceState(history.state, "", window.location.pathname);
    }

    let frame = 0;
    let lastSave = 0;
    const update = () => {
      frame = 0;
      const f = fraction();
      if (bar.current) bar.current.style.transform = `scaleX(${f})`;
      const now = Date.now();
      if (now - lastSave > 800) {
        lastSave = now;
        savePlace(thinker, text, { position, title, progress: f, at: now });
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    // Save the exact place when leaving the page.
    const onHide = () => savePlace(thinker, text, { position, title, progress: fraction(), at: Date.now() });
    window.addEventListener("pagehide", onHide);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pagehide", onHide);
      onHide();
    };
  }, [thinker, text, position, title]);

  return (
    <div className="rd-progress" aria-hidden="true">
      <div ref={bar} />
    </div>
  );
}
