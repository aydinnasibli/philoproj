import { useCallback, useSyncExternalStore } from "react";

/* Thinker of the day: picked from the date alone, so everyone sees the same thinker on the same day and the
 * home page can stay prerendered. Days run on UTC. Thinkers without a quote are skipped. Each thinker comes up
 * once per round, in an order shuffled afresh every round. */

const DAY_MS = 86_400_000;
const CLOSED_KEY = "tlm:today-closed";
const CHANGE_EVENT = "tlm:today-change";

/** FNV-1a: a small stable hash for the shuffle. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function pickThinkerOfDay<T extends { slug: string; hookQuote: string }>(nodes: T[], day: number): T | null {
  const pool = nodes.filter((n) => n.hookQuote.trim()).sort((a, b) => a.slug.localeCompare(b.slug));
  if (pool.length === 0) return null;
  const round = Math.floor(day / pool.length);
  const order = [...pool].sort((a, b) => hash(`${round}:${a.slug}`) - hash(`${round}:${b.slug}`));
  return order[day % pool.length];
}

// The day number, and whether today's card was closed, come from the browser only. On the server (and while
// hydrating) both read as "unknown", so the server HTML and the first browser render match.
const noop = () => () => {};
const today = () => Math.floor(Date.now() / DAY_MS);
const unknownDay = () => null;

function subscribeClosed(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
// Kept here too, so closing works for this page even where storage is blocked.
let closedInMemory: number | null = null;
function readClosedDay(): number | null {
  try {
    const v = Number(localStorage.getItem(CLOSED_KEY));
    return Number.isFinite(v) && v > 0 ? v : closedInMemory;
  } catch {
    return closedInMemory;
  }
}

/** Today's thinker (null until mounted), whether the reader closed today's card, and a way to close it. */
export function useThinkerOfDay<T extends { slug: string; hookQuote: string }>(nodes: T[]) {
  const day = useSyncExternalStore(noop, today, unknownDay);
  const closedDay = useSyncExternalStore(subscribeClosed, readClosedDay, unknownDay);
  const node = day === null ? null : pickThinkerOfDay(nodes, day);
  const close = useCallback(() => {
    if (day === null) return;
    closedInMemory = day;
    try { localStorage.setItem(CLOSED_KEY, String(day)); } catch { /* storage blocked: closed for this page only */ }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }, [day]);
  return { node, closed: day !== null && closedDay === day, close };
}
