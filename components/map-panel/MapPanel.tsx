"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, MessageSquare, X } from "lucide-react";
import type { LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { shortName } from "@/lib/thinker-names";
import ThinkerView from "./ThinkerView";
import SchoolView from "./SchoolView";

export type PanelItem = { kind: "thinker" | "school"; id: string };

/** The panel's width beside the map on desktop. */
export const MAP_PANEL_W = 400;

const same = (a: PanelItem | null | undefined, b: PanelItem | null | undefined) => !!a && !!b && a.kind === b.kind && a.id === b.id;

interface Props {
  /** What the map has open, or null when the panel is closed. */
  open: PanelItem | null;
  /** The kind this page's map shows. Opening one of those moves the map; the other kind opens inside the panel. */
  mapKind: PanelItem["kind"];
  nodes: LineageNode[];
  schools: SchoolWithPhilosophers[];
  onOpen: (id: string) => void;
  onClose: () => void;
}

/* The panel for a thinker or a school, on the network and the lineage pages alike: a side panel on desktop,
 * a bottom sheet on phones. Names inside it open in it, and it keeps a way back to what was open before. */
export default function MapPanel({ open, mapKind, nodes, schools, onOpen, onClose }: Props) {
  const isMobile = useIsMobile() ?? false;
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  const byId = useMemo(() => new Map(nodes.map((n) => [n._id, n])), [nodes]);
  const schoolById = useMemo(() => new Map(schools.map((s) => [s._id, s])), [schools]);

  // What has been open, newest last. Something opened on the map joins it, so the back link leads to the one before.
  const [trail, setTrail] = useState<PanelItem[]>(open ? [open] : []);
  const [seen, setSeen] = useState(open);
  if (!same(open, seen) && !(open === null && seen === null)) {
    setSeen(open);
    setTrail((t) => (open === null ? [] : same(t.at(-1), open) ? t : [...t, open].slice(-30)));
  }
  const top = trail.at(-1) ?? null;
  const previous = trail.at(-2) ?? null;

  const go = (item: PanelItem) => {
    if (same(item, top)) return;
    if (item.kind === mapKind) onOpen(item.id);
    else setTrail((t) => [...t, item].slice(-30));
  };
  const back = () => {
    if (!previous) return;
    setTrail((t) => t.slice(0, -1));
    // Back to something the map shows moves the map too, without adding it to the trail again.
    if (previous.kind === mapKind) { setSeen(previous); onOpen(previous.id); }
  };

  // Focus moves in once, when the panel opens; Escape closes it.
  const isOpen = top !== null;
  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  // Each new thinker or school starts from the top.
  const topKey = top ? `${top.kind}:${top.id}` : "";
  useLayoutEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [topKey]);

  const thinker = top?.kind === "thinker" ? byId.get(top.id) : undefined;
  const school = top?.kind === "school" ? schoolById.get(top.id) : undefined;
  if (!thinker && !school) return null;

  const backLabel = previous
    ? previous.kind === "thinker"
      ? (byId.get(previous.id) ? shortName(byId.get(previous.id)!) : "")
      : (schoolById.get(previous.id)?.title ?? "")
    : "";
  const title = thinker ? thinker.name : school!.title;

  return (
    <aside
      ref={panelRef}
      data-panel="true"
      role="dialog"
      aria-modal="false"
      aria-label={`${title}, details`}
      onClick={(e) => e.stopPropagation()}
      style={isMobile ? undefined : { width: MAP_PANEL_W }}
      className={`fixed z-60 overflow-y-auto overflow-x-hidden overscroll-contain bg-stone-50 dark:bg-stone-900 motion-reduce:animate-none ${
        isMobile
          ? "animate-sheet-in inset-x-0 bottom-0 max-h-[88dvh] rounded-t-2xl border-t border-zinc-950/10 dark:border-stone-100/10 shadow-[0_-12px_60px_rgba(17,21,26,0.18)]"
          : "animate-panel-in right-0 top-0 bottom-0 border-l border-zinc-950/8 dark:border-stone-100/10 shadow-[-12px_0_40px_rgba(17,21,26,0.06)]"
      }`}
    >
      <div className="relative px-6 pt-14 pb-14">
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="absolute right-2 top-1.5 z-10 size-11 grid place-items-center border-0 bg-transparent rounded-full text-zinc-600 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:bg-zinc-900/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
        >
          <X size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
        {previous && backLabel && (
          <button
            type="button"
            onClick={back}
            className="absolute left-4 top-2 z-10 inline-flex items-center gap-1.5 h-9 max-w-[calc(100%-5rem)] pl-2.5 pr-3 rounded-full border border-zinc-950/10 dark:border-stone-100/12 bg-white dark:bg-stone-800 font-serif italic text-[15px] text-zinc-700 dark:text-stone-300 cursor-pointer transition-colors duration-200 hover:border-zinc-950/30 dark:hover:border-stone-100/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
          >
            <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" className="shrink-0" />
            <span className="sr-only">Back to </span>
            <span className="truncate">{backLabel}</span>
          </button>
        )}

        <div key={topKey} className="animate-fade-in motion-reduce:animate-none">
          {thinker && <ThinkerView node={thinker} nodes={nodes} byId={byId} schools={schools} go={go} />}
          {school && <SchoolView school={school} go={go} />}
        </div>

        <div className="flex flex-wrap gap-2.5 mt-7">
          {thinker ? (
            <>
              <Link
                href={`/philosophers/${thinker.slug}`}
                className="flex-1 inline-flex items-center justify-center h-[46px] px-6 rounded-xs bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline whitespace-nowrap transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
              >
                Read the full entry
              </Link>
              <Link
                href={`/dialogue?with=${encodeURIComponent(thinker.slug)}`}
                className="inline-flex items-center justify-center gap-3 h-[46px] px-[18px] rounded-xs border border-zinc-950/15 dark:border-stone-100/15 bg-transparent font-cinzel text-[11.5px] tracking-[0.22em] uppercase text-zinc-900 dark:text-stone-100 no-underline whitespace-nowrap transition-colors duration-200 hover:bg-white hover:border-zinc-950/28 dark:hover:bg-stone-800 dark:hover:border-stone-100/30"
              >
                <MessageSquare size={16} strokeWidth={1.6} aria-hidden="true" />
                Ask a question
              </Link>
            </>
          ) : (
            <Link
              href={`/schools/${school!.slug}`}
              className="flex-1 inline-flex items-center justify-center gap-3 h-[46px] rounded-xs bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
            >
              Read the chapter
              <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </aside>
  );
}
