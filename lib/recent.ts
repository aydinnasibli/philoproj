/* What this browser has opened lately (thinkers and paths), kept in localStorage so the home page can offer a
 * way back in and a thinker not yet visited. The thinkers join the reader's account the first time they sign in. */

export type RecentKind = "thinker" | "path";
export type RecentVisit = { kind: RecentKind; slug: string; title: string; at: number };

const KEY = "tlm:recent";
const EVENT = "tlm:recent-change";
const KEEP = 200;

export function readRecent(): RecentVisit[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(raw)
      ? raw.filter(
          (v): v is RecentVisit =>
            !!v && (v.kind === "thinker" || v.kind === "path") && typeof v.slug === "string" && typeof v.title === "string",
        )
      : [];
  } catch {
    return [];
  }
}

export function recordVisit(kind: RecentKind, slug: string, title: string) {
  try {
    const rest = readRecent().filter((v) => !(v.kind === kind && v.slug === slug));
    localStorage.setItem(KEY, JSON.stringify([{ kind, slug, title, at: Date.now() }, ...rest].slice(0, KEEP)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Storage blocked: the visit simply isn't remembered.
  }
}

export function clearRecent() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

/** For useSyncExternalStore: changes in this tab and in others. */
export function subscribeRecent(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The raw stored string, a stable snapshot for useSyncExternalStore. */
export function recentSnapshot(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
