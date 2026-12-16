/* Where a reader left off in a book, kept in this browser (localStorage), one entry per book. */

export type ReadingPlace = { position: number; title: string; progress: number; at: number };

const key = (thinker: string, text: string) => `reader:${thinker}/${text}`;
const EVENT = "reader-place";

export function readPlace(thinker: string, text: string): ReadingPlace | null {
  try {
    const raw = localStorage.getItem(key(thinker, text));
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<ReadingPlace>;
    return typeof p.position === "number" && typeof p.title === "string"
      ? { position: p.position, title: p.title, progress: Number(p.progress) || 0, at: Number(p.at) || 0 }
      : null;
  } catch {
    return null; // storage blocked or the entry is damaged
  }
}

export function savePlace(thinker: string, text: string, place: ReadingPlace) {
  try {
    localStorage.setItem(key(thinker, text), JSON.stringify(place));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Private mode or storage full: the reader works without a saved place.
  }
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
