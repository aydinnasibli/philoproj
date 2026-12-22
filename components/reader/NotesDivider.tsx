"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { NOTES_SHARE, type NotesShare } from "./reading-place";

const PHONE = "(max-width: 767px)";
const clamp = (v: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, v));

/**
 * The line between the book and the notes. Drag it, or use the arrow keys, to give one side more room;
 * a double click puts it back. Beside the book it sets the notes' width, on a phone their height.
 */
export default function NotesDivider({ rootRef, share, onShare, onMove }: {
  /** The reader: its --notes-w and --notes-h size the split. */
  rootRef: RefObject<HTMLDivElement | null>;
  share: NotesShare;
  onShare: (s: NotesShare) => void;
  /** Runs a change of layout while holding the reader's place in the text. */
  onMove: (change: () => void) => void;
}) {
  const [phone, setPhone] = useState(false);
  const live = useRef<number | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const read = () => setPhone(mq.matches);
    read();
    mq.addEventListener("change", read);
    return () => {
      mq.removeEventListener("change", read);
      cancelAnimationFrame(frame.current);
    };
  }, []);

  const side = phone ? "h" : "w";
  const limits = NOTES_SHARE[side];

  const commit = (v: number) => onMove(() => onShare({ ...share, [side]: clamp(v, limits) }));

  const drag = (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const root = rootRef.current;
    if (!root) return;
    const box = root.getBoundingClientRect();
    const sheet = root.querySelector(".rdr-notes")?.getBoundingClientRect();
    const v = phone && sheet ? ((sheet.bottom - e.clientY) / window.innerHeight) * 100 : ((box.right - e.clientX) / box.width) * 100;
    live.current = clamp(v, limits);
    if (frame.current) return;
    // The size goes straight to the style while dragging: re-rendering the reader each frame would lag.
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      if (live.current !== null) onMove(() => root.style.setProperty(`--notes-${side}`, String(live.current)));
    });
  };

  const drop = () => {
    delete document.documentElement.dataset.readerDrag;
    if (live.current === null) return;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    commit(live.current);
    live.current = null;
  };

  return (
    <div
      className="rdr-divide"
      role="separator"
      tabIndex={0}
      aria-label="Resize notes"
      aria-controls="rdr-notes"
      aria-orientation={phone ? "horizontal" : "vertical"}
      aria-valuenow={Math.round(share[side])}
      aria-valuemin={limits[0]}
      aria-valuemax={limits[1]}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        document.documentElement.dataset.readerDrag = side;
      }}
      onPointerMove={drag}
      onLostPointerCapture={drop}
      onDoubleClick={() => commit(NOTES_SHARE.initial[side])}
      onKeyDown={(e) => {
        const more = phone ? "ArrowUp" : "ArrowLeft";
        const less = phone ? "ArrowDown" : "ArrowRight";
        if (e.key !== more && e.key !== less) return;
        e.preventDefault();
        commit(share[side] + (e.key === more ? 3 : -3));
      }}
    />
  );
}
