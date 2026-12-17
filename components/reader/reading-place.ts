/*
 * What the reader keeps in this browser (localStorage): where they left off in each book, the chapters
 * they have finished, their highlights, and their reading settings. Nothing here reaches the server.
 */

export type ReadingPlace = { position: number; title: string; progress: number; at: number };
export type Highlight = {
  position: number;
  /** The block's index in the chapter (data-b) and the character range inside its text. */
  block: number;
  start: number;
  end: number;
  text: string;
  /** Also saved to My Notes. */
  note: boolean;
  at: number;
};
export type ReaderPrefs = { size: number; leading: "snug" | "normal" | "open"; face: "serif" | "sans"; paper: "page" | "sepia" | "night"; width: "narrow" | "wide" };

export const TEXT_SIZES = [16, 17.5, 19, 20.5, 22, 24] as const;
export const DEFAULT_PREFS: ReaderPrefs = { size: 2, leading: "normal", face: "serif", paper: "page", width: "narrow" };

const key = (thinker: string, text: string) => `reader:${thinker}/${text}`;
const readKey = (thinker: string, text: string) => `reader-read:${thinker}/${text}`;
const hlKey = (thinker: string, text: string) => `reader-hl:${thinker}/${text}`;
const PREFS = "reader-prefs";
const EVENT = "reader-place";

function load(k: string): unknown {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // storage blocked or the entry is damaged
  }
}
function store(k: string, value: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Private mode or storage full: the reader works without it.
  }
}

export function readPlace(thinker: string, text: string): ReadingPlace | null {
  const p = load(key(thinker, text)) as Partial<ReadingPlace> | null;
  return p && typeof p.position === "number" && typeof p.title === "string"
    ? { position: p.position, title: p.title, progress: Number(p.progress) || 0, at: Number(p.at) || 0 }
    : null;
}

export function savePlace(thinker: string, text: string, place: ReadingPlace) {
  store(key(thinker, text), place);
}

export function readChapters(thinker: string, text: string): number[] {
  const v = load(readKey(thinker, text));
  return Array.isArray(v) ? v.filter((n): n is number => typeof n === "number") : [];
}

export function markRead(thinker: string, text: string, position: number) {
  const list = readChapters(thinker, text);
  if (!list.includes(position)) store(readKey(thinker, text), [...list, position]);
}

export function readHighlights(thinker: string, text: string): Highlight[] {
  const v = load(hlKey(thinker, text));
  return Array.isArray(v) ? (v as Highlight[]).filter((h) => typeof h?.position === "number" && typeof h.text === "string") : [];
}

export function saveHighlights(thinker: string, text: string, list: Highlight[]) {
  store(hlKey(thinker, text), list);
}

export function readPrefs(): ReaderPrefs {
  const v = load(PREFS) as Partial<ReaderPrefs> | null;
  const p = { ...DEFAULT_PREFS, ...(v ?? {}) };
  if (!(p.size >= 0 && p.size < TEXT_SIZES.length)) p.size = DEFAULT_PREFS.size;
  return p;
}

export function savePrefs(p: ReaderPrefs) {
  store(PREFS, p);
}

/** Share of the author's own text read so far, from the saved place (0 when there is none). */
export function bookProgress(place: ReadingPlace | null, chapterWords: number[], startPosition: number): number {
  if (!place) return 0;
  let total = 0;
  let done = 0;
  chapterWords.forEach((w, i) => {
    const pos = i + 1;
    if (pos < startPosition) return;
    total += w;
    if (pos < place.position) done += w;
    else if (pos === place.position) done += w * place.progress;
  });
  return total > 0 ? Math.min(1, done / total) : 0;
}

/** For useSyncExternalStore: changes in this tab and in others. */
export function subscribePlace(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
