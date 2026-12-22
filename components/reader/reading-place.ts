/*
 * What the reader keeps in this browser (localStorage): where they left off in each book, the chapters
 * they have finished, their highlights, their shelf, and their reading settings. Signed out, nothing here
 * reaches the server; signed in, ReadingSync keeps it level with the reader's account. What has changed since
 * the last sync is listed under DIRTY, and highlights removed since then under GONE.
 */

import { clearRecent } from "@/lib/recent";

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
const shelfKey = (thinker: string, text: string) => `reader-shelf:${thinker}/${text}`;
const doneKey = (thinker: string, text: string) => `reader-done:${thinker}/${text}`;
const PREFS = "reader-prefs";
const PREFS_AT = "reader-prefs-at";
const DIRTY = "reader-dirty";
const GONE = "reader-gone";
const OWNER = "reader-owner";
const EVENT = "reader-place";

function load(k: string): unknown {
  try {
    const raw = localStorage.getItem(k);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null; // storage blocked or the entry is damaged
  }
}
/** Writes without telling anyone. */
function put(k: string, value: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the reader works without it.
  }
}
const announce = () => window.dispatchEvent(new Event(EVENT));
function store(k: string, value: unknown) {
  put(k, value);
  announce();
}

/** Marks a book ("plato/apology"), or the settings (PREFS), as changed since the last sync. */
function touch(what: string) {
  // The time tells a change made during a sync from the one being sent.
  put(DIRTY, { ...(load(DIRTY) as Record<string, number> | null), [what]: Date.now() + Math.random() });
}

export function readPlace(thinker: string, text: string): ReadingPlace | null {
  const p = load(key(thinker, text)) as Partial<ReadingPlace> | null;
  return p && typeof p.position === "number" && typeof p.title === "string"
    ? { position: p.position, title: p.title, progress: Number(p.progress) || 0, at: Number(p.at) || 0 }
    : null;
}

export function savePlace(thinker: string, text: string, place: ReadingPlace) {
  touch(`${thinker}/${text}`);
  store(key(thinker, text), place);
}

export function readChapters(thinker: string, text: string): number[] {
  const v = load(readKey(thinker, text));
  return Array.isArray(v) ? v.filter((n): n is number => typeof n === "number") : [];
}

export function markRead(thinker: string, text: string, position: number) {
  const list = readChapters(thinker, text);
  if (list.includes(position)) return;
  touch(`${thinker}/${text}`);
  store(readKey(thinker, text), [...list, position]);
}

/** When the book was finished, or 0. */
export const readDone = (thinker: string, text: string) => Number(load(doneKey(thinker, text))) || 0;

/** The last chapter was read to its end. It only counts once half the book has been read, so a look at the last page doesn't. */
export function markDone(thinker: string, text: string, chapters: number, startPosition: number) {
  const own = readChapters(thinker, text).filter((c) => c >= startPosition).length;
  if (readDone(thinker, text) || own < (chapters - startPosition + 1) / 2) return;
  touch(`${thinker}/${text}`);
  store(doneKey(thinker, text), Date.now());
}

export type Shelved = { saved: boolean; at: number };
export function readShelf(thinker: string, text: string): Shelved {
  const v = load(shelfKey(thinker, text)) as Partial<Shelved> | null;
  return { saved: v?.saved === true, at: Number(v?.at) || 0 };
}
export function setShelved(thinker: string, text: string, saved: boolean) {
  touch(`${thinker}/${text}`);
  store(shelfKey(thinker, text), { saved, at: Date.now() });
}

export function readHighlights(thinker: string, text: string): Highlight[] {
  const v = load(hlKey(thinker, text));
  return Array.isArray(v) ? (v as Highlight[]).filter((h) => typeof h?.position === "number" && typeof h.text === "string") : [];
}

/** The same highlight has the same id on every device. */
export const highlightId = (thinker: string, text: string, h: Highlight) => `${thinker}/${text}/${h.position}.${h.block}.${h.start}.${h.at}`;

type Gone = { id: string; thinker: string; book: string };
const readGone = () => (load(GONE) as Gone[] | null) ?? [];

export function saveHighlights(thinker: string, text: string, list: Highlight[]) {
  const kept = new Set(list.map((h) => highlightId(thinker, text, h)));
  const gone = readHighlights(thinker, text)
    .map((h) => highlightId(thinker, text, h))
    .filter((id) => !kept.has(id));
  if (gone.length) put(GONE, [...readGone(), ...gone.map((id) => ({ id, thinker, book: text }))]);
  touch(`${thinker}/${text}`);
  store(hlKey(thinker, text), list);
}

export function readPrefs(): ReaderPrefs {
  const v = load(PREFS) as Partial<ReaderPrefs> | null;
  const p = { ...DEFAULT_PREFS, ...(v ?? {}) };
  if (!(p.size >= 0 && p.size < TEXT_SIZES.length)) p.size = DEFAULT_PREFS.size;
  return p;
}

export function savePrefs(p: ReaderPrefs) {
  put(PREFS_AT, Date.now());
  touch(PREFS);
  store(PREFS, p);
}

/** How much of the reader the notes take, in percent: their width beside the book, their height on a phone. */
export type NotesShare = { w: number; h: number };
export const NOTES_SHARE = { w: [22, 60], h: [30, 80], initial: { w: 36, h: 50 } as NotesShare } as const;
const NOTES_KEY = "reader-notes";

export function readNotesShare(): NotesShare {
  const v = load(NOTES_KEY) as Partial<NotesShare> | null;
  const pick = (k: "w" | "h") => {
    const n = Number(v?.[k]);
    return n >= NOTES_SHARE[k][0] && n <= NOTES_SHARE[k][1] ? n : NOTES_SHARE.initial[k];
  };
  return { w: pick("w"), h: pick("h") };
}

export function saveNotesShare(s: NotesShare) {
  store(NOTES_KEY, s);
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

/* ── Keeping level with the account (used by ReadingSync) ── */

export type SyncBook = {
  thinker: string;
  book: string;
  place: ReadingPlace | null;
  chapters: number[];
  shelf: Shelved;
  finishedAt: number;
};
export type SyncHighlight = Highlight & { id: string; thinker: string; book: string; deleted: boolean };
export type SyncPrefs = { value: Record<string, string | number>; at: number };
export type SyncState = { books: SyncBook[]; highlights: SyncHighlight[]; prefs: SyncPrefs | null };
/** What a push carried, to tick off once the server has it. */
export type Sent = { dirty: Record<string, number>; gone: string[] };

const BOOK_KEY = /^reader(?:-read|-hl|-shelf|-done)?:([a-z0-9-]+\/[a-z0-9-]+)$/;

export function storedBooks(): string[] {
  const found = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const m = localStorage.key(i)?.match(BOOK_KEY);
      if (m) found.add(m[1]);
    }
  } catch {}
  return [...found];
}

export const readOwner = () => load(OWNER) as string | null;
export const setOwner = (userId: string) => put(OWNER, userId);
export const hasUnsynced = () => Object.keys((load(DIRTY) as object | null) ?? {}).length > 0 || readGone().length > 0;

/** What to send: everything here on a first sync, otherwise what has changed. */
export function collect(everything: boolean): { state: SyncState; sent: Sent } {
  const dirty = (load(DIRTY) as Record<string, number> | null) ?? {};
  const names = everything ? storedBooks() : Object.keys(dirty).filter((k) => k !== PREFS);
  const books: SyncBook[] = [];
  const highlights: SyncHighlight[] = [];
  for (const name of names) {
    const [thinker, book] = name.split("/");
    books.push({
      thinker,
      book,
      place: readPlace(thinker, book),
      chapters: readChapters(thinker, book),
      shelf: readShelf(thinker, book),
      finishedAt: readDone(thinker, book),
    });
    for (const h of readHighlights(thinker, book)) highlights.push({ ...h, id: highlightId(thinker, book, h), thinker, book, deleted: false });
  }
  const gone = readGone();
  for (const g of gone) highlights.push({ ...g, position: 0, block: 0, start: 0, end: 0, text: "", note: false, at: 0, deleted: true });
  const at = Number(load(PREFS_AT)) || 0;
  const prefs = at && (everything || PREFS in dirty) ? { value: readPrefs(), at } : null;
  return { state: { books, highlights, prefs }, sent: { dirty, gone: gone.map((g) => g.id) } };
}

/** The server has these. A book changed again meanwhile stays on the list. */
export function settle(sent: Sent) {
  const now = (load(DIRTY) as Record<string, number> | null) ?? {};
  put(DIRTY, Object.fromEntries(Object.entries(now).filter(([k, v]) => sent.dirty[k] !== v)));
  put(GONE, readGone().filter((g) => !sent.gone.includes(g.id)));
}

/** Takes in what the account holds, keeping whichever side is newer. */
export function absorb(state: SyncState) {
  for (const b of state.books) {
    const { thinker, book } = b;
    if (b.place && b.place.at > (readPlace(thinker, book)?.at ?? 0)) put(key(thinker, book), b.place);
    const read = readChapters(thinker, book);
    const more = b.chapters.filter((c) => !read.includes(c));
    if (more.length) put(readKey(thinker, book), [...read, ...more]);
    if (b.shelf.at > readShelf(thinker, book).at) put(shelfKey(thinker, book), b.shelf);
    if (b.finishedAt && !readDone(thinker, book)) put(doneKey(thinker, book), b.finishedAt);
  }
  const gone = new Set(readGone().map((g) => g.id));
  const byBook = new Map<string, SyncHighlight[]>();
  for (const h of state.highlights) {
    const k = `${h.thinker}/${h.book}`;
    const list = byBook.get(k);
    if (list) list.push(h);
    else byBook.set(k, [h]);
  }
  for (const [k, theirs] of byBook) {
    const [thinker, book] = k.split("/");
    const dropped = new Set(theirs.filter((h) => h.deleted).map((h) => h.id));
    const mine = readHighlights(thinker, book);
    const have = new Set(mine.map((h) => highlightId(thinker, book, h)));
    const next = [
      ...mine.filter((h) => !dropped.has(highlightId(thinker, book, h))),
      ...theirs
        .filter((h) => !h.deleted && !have.has(h.id) && !gone.has(h.id))
        .map(({ position, block, start, end, text, note, at }) => ({ position, block, start, end, text, note, at })),
    ];
    if (next.length !== mine.length || dropped.size) put(hlKey(thinker, book), next);
  }
  if (state.prefs && state.prefs.at > (Number(load(PREFS_AT)) || 0)) {
    put(PREFS, state.prefs.value);
    put(PREFS_AT, state.prefs.at);
  }
  announce();
}

/** Clears this browser's copy, when its account signs out or another one signs in. */
export function forget() {
  const books = storedBooks();
  try {
    for (const name of books) {
      const [thinker, book] = name.split("/");
      for (const k of [key, readKey, hlKey, shelfKey, doneKey]) localStorage.removeItem(k(thinker, book));
    }
    for (const k of [PREFS, PREFS_AT, DIRTY, GONE, OWNER]) localStorage.removeItem(k);
  } catch {}
  clearRecent();
  announce();
}

/** Every highlight in this browser, with its book. */
export function allHighlights(): (Highlight & { thinker: string; book: string })[] {
  return storedBooks().flatMap((name) => {
    const [thinker, book] = name.split("/");
    return readHighlights(thinker, book).map((h) => ({ ...h, thinker, book }));
  });
}

/** One string that changes with anything kept here, a stable snapshot for useSyncExternalStore. */
export function readingSnapshot(): string {
  try {
    return storedBooks()
      .sort()
      .map((name) => {
        const [t, b] = name.split("/");
        return [name, ...[key, readKey, hlKey, shelfKey, doneKey].map((k) => localStorage.getItem(k(t, b)) ?? "")].join("=");
      })
      .join("|");
  } catch {
    return "";
  }
}
