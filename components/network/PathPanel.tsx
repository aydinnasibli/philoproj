"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
import type { MapPath } from "@/lib/types";

/* The path panel on the home map (/?path=<slug>): the path's steps in order, the current one open.
 * Picking a step moves the map to it; a thinker step can be opened in the thinker panel. */

const label = "font-cinzel font-normal text-[10.5px] leading-[1.1] tracking-[0.22em] uppercase text-zinc-600 dark:text-stone-400";

export default function PathPanel({
  path,
  done,
  bottomInset,
  onShowStep,
  onOpenThinker,
  onClose,
}: {
  path: MapPath;
  /** Indexes of the steps the signed-in reader has finished. */
  done: Set<number>;
  bottomInset: number;
  onShowStep: (index: number) => void;
  onOpenThinker: (id: string) => void;
  onClose: () => void;
}) {
  const total = path.steps.length;
  const current = path.steps.findIndex((_, i) => !done.has(i));
  // The open step: the reader's pick, else the first one not yet done.
  const [picked, setPicked] = useState<number | null>(null);
  const open = picked ?? (current === -1 ? 0 : current);

  return (
    <aside
      data-panel="true"
      aria-label={`${path.title}: guided path`}
      onClick={(e) => e.stopPropagation()}
      className="fixed z-60 right-0 top-0 w-[min(400px,40vw)] overflow-y-auto overflow-x-hidden bg-stone-50 dark:bg-stone-900 border-l border-zinc-950/8 dark:border-stone-100/10 shadow-[-12px_0_40px_rgba(17,21,26,0.06)] animate-[panel-slide-in_0.4s_cubic-bezier(0.22,1,0.36,1)]"
      style={{ bottom: bottomInset }}
    >
      <div className="relative px-[30px] pt-7 pb-16">
        <button
          type="button"
          onClick={onClose}
          aria-label="Leave the path"
          className="absolute right-3 top-3 w-11 h-11 grid place-items-center border-0 bg-transparent rounded-full text-zinc-600 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:bg-zinc-900/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
        >
          <X size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>

        <div className={label}>Guided path · {path.difficulty}</div>
        <h2 className="mt-3 mb-0 pr-8 font-serif italic font-medium text-[34px] leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
          {path.title}
        </h2>
        {path.description && (
          <p className="mt-2.5 mb-0 font-serif text-[16px] leading-[1.5] text-zinc-700 dark:text-stone-300">{path.description}</p>
        )}

        <div className="mt-4 flex items-center gap-2.5">
          <div className="flex-1 flex gap-1" aria-hidden="true">
            {path.steps.map((_, i) => (
              <span key={i} className={`flex-1 h-1 rounded-full ${done.has(i) ? "bg-zinc-950 dark:bg-stone-100" : "bg-zinc-200 dark:bg-zinc-700"}`} />
            ))}
          </div>
          <span className="font-sans text-xs text-zinc-600 dark:text-stone-400 whitespace-nowrap">
            {done.size > 0 ? `${done.size} of ${total} done` : `${total} steps`}
            {path.estimatedMinutes > 0 && ` · ${path.estimatedMinutes} min`}
          </span>
        </div>

        <ol className="list-none m-0 mt-4 p-0">
          {path.steps.map((step, i) => {
            const isDone = done.has(i);
            const isOpen = i === open;
            return (
              <li
                key={i}
                className={isOpen
                  ? "my-1 -mx-3.5 px-3.5 py-3.5 rounded-[4px] bg-stone-100 dark:bg-stone-800/70 border border-zinc-950/8 dark:border-stone-100/10"
                  : "border-b border-zinc-950/8 dark:border-stone-100/10"}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => { setPicked(i); onShowStep(i); }}
                  className={`w-full flex items-start gap-3.5 border-0 bg-transparent p-0 text-left cursor-pointer ${isOpen ? "" : "py-2.5 min-h-12"} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400`}
                >
                  <span
                    className={`shrink-0 w-[26px] h-[26px] mt-px rounded-full grid place-items-center font-sans text-[11px] font-semibold ${
                      isDone || isOpen
                        ? "bg-zinc-950 text-stone-50 dark:bg-stone-100 dark:text-zinc-950"
                        : "border-[1.5px] border-zinc-400 text-zinc-600 dark:border-zinc-500 dark:text-stone-400"
                    }`}
                  >
                    {isDone ? <Check size={12} strokeWidth={3} aria-label="Done" /> : i + 1}
                  </span>
                  <span className="min-w-0">
                    <span className={`block font-serif leading-[1.2] ${isOpen ? "italic font-medium text-[20px] text-zinc-950 dark:text-stone-100" : `text-[17px] ${isDone ? "text-zinc-600 dark:text-stone-400" : "text-zinc-900 dark:text-stone-100"}`}`}>
                      {step.title}
                    </span>
                    <span className="block mt-1 font-sans text-[12.5px] leading-[1.3] text-zinc-600 dark:text-stone-400">{step.label}</span>
                  </span>
                </button>

                {isOpen && (
                  <div className="pl-10">
                    {step.description && (
                      <p className="mt-2 mb-0 font-serif text-[15.5px] leading-[1.5] text-zinc-700 dark:text-stone-300">{step.description}</p>
                    )}
                    {step.type === "philosopher" && step.philosopherId ? (
                      <button
                        type="button"
                        onClick={() => onOpenThinker(step.philosopherId!)}
                        className="mt-3 inline-flex items-center h-11 px-[18px] rounded-xs border-0 bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[10.5px] tracking-[0.16em] uppercase whitespace-nowrap cursor-pointer transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
                      >
                        Open {step.label}
                      </button>
                    ) : (
                      <Link
                        href={step.href}
                        className="mt-3 inline-flex items-center h-11 px-4 rounded-xs border border-zinc-950/15 dark:border-stone-100/15 font-cinzel text-[10.5px] tracking-[0.16em] uppercase text-zinc-950 dark:text-stone-100 no-underline whitespace-nowrap transition-colors duration-200 hover:border-zinc-950/35 hover:bg-white dark:hover:border-stone-100/35 dark:hover:bg-stone-800"
                      >
                        {step.type === "school" ? `Read about ${step.label}` : "Read it on the path page"}
                      </Link>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        <Link
          href={`/paths/${path.slug}`}
          className="inline-flex items-center gap-2 mt-6 min-h-11 font-sans text-sm text-zinc-700 dark:text-stone-300 underline underline-offset-4 decoration-zinc-950/25 dark:decoration-stone-100/30 hover:text-zinc-950 dark:hover:text-stone-100"
        >
          Back to the path page
        </Link>
      </div>
    </aside>
  );
}
