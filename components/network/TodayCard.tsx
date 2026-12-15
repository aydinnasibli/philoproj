"use client";

import Image from "next/image";
import { X } from "lucide-react";
import type { LineageNode } from "@/lib/types";
import { shortName } from "@/lib/thinker-names";

/* Thinker of the day: a quote card at the top left of the home map (or at the top of the phone list).
 * "Show on map" (phones: "Read more") opens the thinker; × hides the card until tomorrow. */

export default function TodayCard({
  node,
  onShow,
  onClose,
  variant = "map",
  className = "",
  style,
}: {
  node: LineageNode;
  onShow: () => void;
  onClose: () => void;
  variant?: "map" | "list";
  className?: string;
  style?: React.CSSProperties;
}) {
  const name = shortName(node);
  return (
    <section
      aria-label="Thinker of the day"
      // On the map: not part of the map (no panning or zooming from here).
      {...(variant === "map" ? { "data-panel": "" } : undefined)}
      style={style}
      className={`flex items-center gap-3.5 rounded-[4px] bg-stone-50/96 dark:bg-stone-900/96 border border-zinc-950/8 dark:border-stone-100/10 shadow-[0_2px_12px_rgba(17,21,26,0.08)] ${
        variant === "map" ? "py-3 pl-4 pr-2" : "py-3 pl-3.5 pr-1.5 items-start"
      } ${className}`}
    >
      <button
        type="button"
        onClick={onShow}
        aria-label={variant === "map" ? `Show ${name} on the map` : `Read about ${name}`}
        className="relative shrink-0 w-12 h-12 p-0 border-0 rounded-full overflow-hidden grid place-items-center bg-zinc-900 text-stone-50 font-serif italic text-xl shadow-[0_0_0_1px_rgba(9,9,11,0.1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
      >
        {node.avatarUrl
          ? <Image src={node.avatarUrl} alt="" fill sizes="48px" className="object-cover saturate-[.55] contrast-[1.02]" />
          : node.name.charAt(0)}
      </button>

      <div className="flex-1 min-w-0">
        <div className="font-cinzel text-[10.5px] leading-[1.2] tracking-[0.14em] uppercase text-zinc-600 dark:text-stone-400">
          Thinker of the day · {node.name.split(" ").at(-1)}
        </div>
        <q
          title={variant === "map" ? node.hookQuote : undefined}
          className={`mt-1.5 font-serif italic text-[17px] leading-[1.3] text-zinc-900 dark:text-stone-100 ${variant === "map" ? "line-clamp-2" : "block"}`}
        >
          {node.hookQuote}
        </q>
        {variant === "list" && (
          <button
            type="button"
            onClick={onShow}
            className="mt-1 -ml-0.5 min-h-11 px-0.5 border-0 bg-transparent font-sans text-[13px] text-zinc-700 dark:text-stone-300 underline underline-offset-4 decoration-zinc-950/25 dark:decoration-stone-100/30 cursor-pointer"
          >
            Read about {name}
          </button>
        )}
      </div>

      {variant === "map" && (
        <button
          type="button"
          onClick={onShow}
          className="hidden lg:inline-flex shrink-0 items-center h-11 px-3.5 rounded-xs border border-zinc-950/15 dark:border-stone-100/15 bg-transparent font-cinzel text-[10px] tracking-[0.14em] uppercase text-zinc-950 dark:text-stone-100 whitespace-nowrap cursor-pointer transition-colors duration-200 hover:border-zinc-950/35 hover:bg-white dark:hover:border-stone-100/35 dark:hover:bg-stone-800"
        >
          Show on map
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label="Hide the thinker of the day until tomorrow"
        className="shrink-0 w-11 h-11 grid place-items-center border-0 bg-transparent rounded-full text-zinc-600 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:bg-zinc-900/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100"
      >
        <X size={16} strokeWidth={1.6} aria-hidden="true" />
      </button>
    </section>
  );
}
