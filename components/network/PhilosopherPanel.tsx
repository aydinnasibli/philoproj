"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { MessageSquare, X } from "lucide-react";
import type { LineageNode, SchoolWithPhilosophers } from "@/lib/types";
import { useIsMobile } from "@/lib/hooks/useIsMobile";
import { shortName } from "@/lib/thinker-names";

/* The map's thinker panel, as in design-mockups/r4-3.html: portrait + era, name, years · branch, quote,
 * summary, then Taught by / Drew on / Taught / Influenced, "Next from…" and the two actions. */

type Rel = "teacher" | "influence" | "student" | "influenced";
type Connection = { node: LineageNode; rel: Rel };

const STRENGTH_ORDER = { strong: 0, medium: 1, weak: 2 } as const;

/** The four groups the mockup lists, strongest link first inside each. */
function buildGroups(node: LineageNode, allNodes: LineageNode[]) {
  const byId = new Map(allNodes.map((n) => [n._id, n]));
  const pick = (links: LineageNode["mentors"], rel: Rel): Connection[] =>
    [...links]
      .sort((a, b) => STRENGTH_ORDER[a.strength] - STRENGTH_ORDER[b.strength])
      .flatMap((l) => {
        const n = byId.get(l.id);
        return n ? [{ node: n, rel }] : [];
      });
  const teachers = pick(node.mentors ?? [], "teacher");
  const students = pick(node.students ?? [], "student");
  const taken = new Set([...teachers, ...students].map((c) => c.node._id));
  const shapedAll = allNodes
    .flatMap((o) => {
      const l = o._id !== node._id && !taken.has(o._id) ? (o.influences ?? []).find((x) => x.id === node._id) : undefined;
      return l ? [{ node: o, rel: "influenced" as const, s: STRENGTH_ORDER[l.strength] }] : [];
    })
    .sort((a, b) => a.s - b.s)
    .map(({ node: n, rel }) => ({ node: n, rel }));
  // A mutual influence (Sartre ↔ de Beauvoir) is listed once, running from the older thinker to the younger.
  const mutual = new Set(shapedAll.map((c) => c.node._id));
  const drewOn = pick(node.influences ?? [], "influence").filter(
    (c) => !taken.has(c.node._id) && !(mutual.has(c.node._id) && c.node.birthYear > node.birthYear),
  );
  const shaped = shapedAll.filter((c) => !drewOn.some((d) => d.node._id === c.node._id));
  return { teachers, drewOn, students, shaped };
}

const fullYear = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;

function Face({ node, size, fontSize }: { node: LineageNode; size: number; fontSize?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: fontSize ?? Math.round(size * 0.42) }}
      className="relative shrink-0 rounded-full overflow-hidden grid place-items-center bg-zinc-900 text-stone-50 font-serif italic shadow-[0_0_0_1px_rgba(9,9,11,0.1)]"
    >
      {node.avatarUrl
        ? <Image src={node.avatarUrl} alt="" fill sizes={`${size}px`} className="object-cover saturate-[.55] contrast-[1.02]" />
        : node.name.charAt(0)}
    </span>
  );
}

interface Props {
  node: LineageNode;
  allNodes: LineageNode[];
  schools: SchoolWithPhilosophers[];
  /** Thinkers already opened this visit (oldest first). */
  visited?: string[];
  onClose: () => void;
  onNavigate: (id: string) => void;
  /** Desktop: room left at the bottom for the map's tips bar (the panel stops above it). */
  bottomInset?: number;
}

const groupTitle = "mt-[26px] mb-2 font-cinzel font-normal text-[10.5px] leading-[1.1] tracking-[0.22em] uppercase text-zinc-600 dark:text-stone-400";

export default function PhilosopherPanel({ node, allNodes, visited = [], onClose, onNavigate, bottomInset = 0 }: Props) {
  // Follows the window: the panel switches between bottom sheet and side panel on resize / rotation.
  const isMobile = useIsMobile() ?? false;
  const panelRef = useRef<HTMLElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  // Focus moves in once, when the panel opens (not on every change of thinker).
  useEffect(() => {
    closeBtnRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Moving to another thinker keeps the panel in place and starts it from the top, as in the mockup.
  useLayoutEffect(() => {
    if (panelRef.current) panelRef.current.scrollTop = 0;
  }, [node._id]);

  const groups = useMemo(() => buildGroups(node, allNodes), [node, allNodes]);
  const total = groups.teachers.length + groups.drewOn.length + groups.students.length + groups.shaped.length;

  // "Next from": students, then those they shaped, then teachers and influences, skipping anyone opened
  // this visit. With three or fewer connections the lists already say it all, so it would only repeat them.
  const next = useMemo(() => {
    if (total <= 3) return [];
    const seen = new Set([node._id, ...visited]);
    return [...groups.students, ...groups.shaped, ...groups.teachers, ...groups.drewOn].filter((c) => !seen.has(c.node._id)).slice(0, 3);
  }, [groups, total, node._id, visited]);

  const call = shortName(node);
  const group = (title: string, list: Connection[], rel: string) =>
    list.length > 0 && (
      <>
        <h3 className={groupTitle}>{title}</h3>
        <ul className="list-none m-0 p-0 border-t border-zinc-950/8 dark:border-stone-100/10">
          {list.map(({ node: n }) => (
            <li key={n._id} className="border-b border-zinc-950/8 dark:border-stone-100/10">
              <button
                type="button"
                onClick={() => onNavigate(n._id)}
                className="w-full flex items-center gap-3 min-h-12 py-1.5 border-0 bg-transparent cursor-pointer text-left font-serif text-lg text-zinc-900 dark:text-stone-100 transition-[background] duration-200 hover:bg-linear-to-r hover:from-zinc-900/4 hover:to-transparent dark:hover:from-stone-100/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
              >
                <Face node={n} size={30} />
                {shortName(n)}
                <small className="ml-auto font-sans text-[11px] tracking-[0.1em] uppercase text-zinc-600 dark:text-stone-400">{rel}</small>
              </button>
            </li>
          ))}
        </ul>
      </>
    );

  return (
    <aside
      ref={panelRef}
      data-panel="true"
      role="dialog"
      aria-modal="false"
      aria-label={`${node.name} — details`}
      onClick={(e) => e.stopPropagation()}
      className={`fixed z-60 overflow-y-auto overflow-x-hidden bg-stone-50 dark:bg-stone-900 ${
        isMobile
          ? "animate-fade-in inset-x-0 bottom-0 max-h-[88vh] rounded-t-2xl border-t border-zinc-950/10 dark:border-stone-100/10 shadow-[0_-12px_60px_rgba(17,21,26,0.18)]"
          : "animate-[panel-slide-in_0.4s_cubic-bezier(0.22,1,0.36,1)] right-0 top-0 w-[min(400px,40vw)] border-l border-zinc-950/8 dark:border-stone-100/10 shadow-[-12px_0_40px_rgba(17,21,26,0.06)]"
      }`}
      style={isMobile ? undefined : { bottom: bottomInset }}
    >
      <div className="relative px-6 md:px-[30px] pt-7 pb-[120px]">
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          className="absolute right-3 top-3 w-11 h-11 grid place-items-center border-0 bg-transparent rounded-full text-zinc-600 dark:text-stone-400 cursor-pointer transition-colors duration-200 hover:bg-zinc-900/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
        >
          <X size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>

        <div className="flex gap-4 items-center">
          <Face node={node} size={76} fontSize={30} />
          {node.eraTitle && (
            <div className="leading-[normal]">
              <span className="inline-flex items-center font-cinzel text-[10px] leading-[normal] tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400 bg-stone-100 dark:bg-stone-800 border border-stone-200 dark:border-stone-700 rounded-full px-[11px] py-[3px] whitespace-nowrap">
                {node.eraTitle}
              </span>
            </div>
          )}
        </div>

        <h2 className="mt-3 mb-1 font-serif italic font-medium text-[38px] leading-none tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
          {shortName(node)}
        </h2>
        <div className="font-sans text-[12.5px] leading-[normal] tracking-[0.06em] text-zinc-600 dark:text-stone-400">
          {fullYear(node.birthYear)} — {fullYear(node.deathYear)}{node.coreBranch ? ` · ${node.coreBranch}` : ""}
        </div>

        {node.hookQuote && (
          <blockquote className="mt-[22px] mx-0 mb-0 font-serif italic text-[21px] leading-[1.38] text-zinc-900 dark:text-stone-100">
            &ldquo;{node.hookQuote}&rdquo;
          </blockquote>
        )}
        {node.shortSummary && (
          <p className="mt-3.5 mb-0 font-serif text-[17.5px] leading-[1.6] text-zinc-700 dark:text-stone-300">{node.shortSummary}</p>
        )}

        {group("Taught by", groups.teachers, "teacher")}
        {group("Drew on", groups.drewOn, "influence")}
        {group("Taught", groups.students, "student")}
        {group("Influenced", groups.shaped, "influenced")}
        {total === 0 && (
          <p className="mt-3.5 mb-0 font-serif text-[17.5px] leading-[1.6] text-zinc-700 dark:text-stone-300">No connections on the map yet.</p>
        )}

        {next.length > 0 && (
          <>
            <h3 className={groupTitle}>Next from {call}</h3>
            <div className="flex flex-wrap gap-2">
              {next.map(({ node: n, rel }) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => onNavigate(n._id)}
                  className="inline-flex items-baseline gap-[7px] min-h-11 px-3.5 py-2.5 rounded-full border border-dashed border-zinc-950/28 dark:border-stone-100/28 bg-transparent font-serif italic text-base leading-none text-zinc-900 dark:text-stone-100 cursor-pointer transition-[background-color,border-color] duration-200 hover:border-solid hover:bg-white dark:hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-700 dark:focus-visible:ring-zinc-400"
                >
                  {shortName(n)}
                  <small className="font-sans not-italic text-[10px] font-medium tracking-[0.1em] uppercase text-zinc-600 dark:text-stone-400">{rel}</small>
                </button>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-wrap gap-2.5 mt-7">
          <Link
            href={`/philosophers/${node.slug}`}
            className="inline-flex items-center justify-center h-[46px] px-[26px] rounded-xs bg-zinc-950 dark:bg-stone-100 text-stone-50 dark:text-zinc-950 font-cinzel text-[11.5px] tracking-[0.22em] uppercase no-underline whitespace-nowrap shadow-[0_8px_32px_rgba(9,9,11,0.2),0_2px_8px_rgba(9,9,11,0.1)] transition-colors duration-200 hover:bg-zinc-800 dark:hover:bg-stone-200"
          >
            Read the full entry
          </Link>
          <Link
            href={`/dialogue?with=${encodeURIComponent(node.slug)}`}
            className="inline-flex items-center justify-center gap-3 h-[46px] px-[18px] rounded-xs border border-zinc-950/15 dark:border-stone-100/15 bg-transparent font-sans text-sm text-zinc-900 dark:text-stone-100 no-underline whitespace-nowrap transition-colors duration-200 hover:bg-stone-50 hover:border-zinc-950/28 dark:hover:bg-stone-800 dark:hover:border-stone-100/30"
          >
            <MessageSquare size={16} strokeWidth={1.6} aria-hidden="true" />
            Ask a question
          </Link>
        </div>
      </div>
    </aside>
  );
}
