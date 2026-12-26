import { createNote, listNotes, updateNote } from "@/app/my-notes/actions";
import type { Note } from "@/components/my-notes/types";
import { genId, notePayload } from "@/components/my-notes/utils";

/*
 * The notes open beside a book. Kept outside React because each chapter is its own page: the open note,
 * and words not saved yet, have to survive going on to the next chapter.
 */

type State = {
  userId: string | null;
  notes: Note[];
  load: "loading" | "ready" | "error";
  openId: string | null;
  save: "idle" | "saving" | "saved" | "error";
  saveError: string;
};

const EMPTY: State = { userId: null, notes: [], load: "loading", openId: null, save: "idle", saveError: "" };
const LOCAL = "new-";
const WAIT = 700;

let state = EMPTY;
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
/** Notes with changes the server has not been sent yet. */
const dirty = new Set<string>();
const saving = new Set<string>();
/** When each note last changed here, so a list that was already on its way cannot undo it. */
const touched = new Map<string, number>();
/** The title a new note starts with; a note holding nothing else is not worth saving. */
let draftTitle = "";

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
}
const find = (id: string) => state.notes.find((n) => n.id === id);
const isLocal = (id: string) => id.startsWith(LOCAL);
const isBlank = (n: Note) => isLocal(n.id) && !n.body.trim() && (n.title === draftTitle || !n.title.trim());

export const getNotes = () => state;
export const getServerNotes = () => EMPTY;
export function subscribeNotes(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export async function loadNotes(userId: string) {
  if (state.userId !== userId) {
    timers.forEach(clearTimeout);
    [timers, dirty, saving, touched].forEach((c) => c.clear());
    set({ ...EMPTY, userId });
  }
  const asked = Date.now();
  const rows = await listNotes().catch(() => null);
  if (state.userId !== userId) return;
  if (!rows) return set({ load: state.load === "ready" ? "ready" : "error" });
  const keep = new Map(
    state.notes
      .filter((n) => isLocal(n.id) || dirty.has(n.id) || saving.has(n.id) || (touched.get(n.id) ?? 0) >= asked)
      .map((n) => [n.id, n]),
  );
  const known = new Set(rows.map((r) => r.id));
  const notes = [...[...keep.values()].filter((n) => !known.has(n.id)), ...rows.map((r) => keep.get(r.id) ?? r)];
  set({ notes, load: "ready", openId: notes.some((n) => n.id === state.openId) ? state.openId : null });
}

export function openNote(id: string) {
  set({ openId: id, save: "idle" });
}

export function closeNote() {
  const open = state.openId ? find(state.openId) : undefined;
  if (open && isBlank(open)) set({ notes: state.notes.filter((n) => n !== open) });
  else if (open) void flush(open.id);
  set({ openId: null });
}

/** Opens an empty note. It reaches My Notes once something is written in it. */
export function startNote(title: string, thinker: string) {
  closeNote();
  draftTitle = title;
  const now = Date.now();
  const note: Note = { id: LOCAL + genId(), title, body: "", tags: [], links: [], marginalia: [], thinker, path: null, pinned: false, wordCount: 0, createdAt: now, updatedAt: now };
  set({ notes: [note, ...state.notes], openId: note.id, save: "idle" });
}

/** Shows a note that was just saved some other way. */
export function showSaved(note: Note) {
  touched.set(note.id, Date.now());
  closeNote();
  set({ notes: [note, ...state.notes.filter((n) => n.id !== note.id)], openId: note.id, save: "idle" });
}

export function editNote(id: string, patch: Pick<Partial<Note>, "title" | "body">, wait = WAIT) {
  const now = Date.now();
  touched.set(id, now);
  dirty.add(id);
  set({ notes: state.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n)) });
  clearTimeout(timers.get(id));
  timers.set(id, setTimeout(() => void flush(id), wait));
}

/** Adds a passage at the end of the open note. False when no note is open. */
export function addToOpenNote(passage: string) {
  const open = state.openId ? find(state.openId) : undefined;
  if (!open) return false;
  const body = open.body.trimEnd();
  editNote(open.id, { body: `${body}${body ? "\n\n" : ""}${passage}\n\n` }, 0);
  return true;
}

export const hasUnsaved = () => saving.size > 0 || [...dirty].some((id) => { const n = find(id); return !!n && !isBlank(n); });

export function flushNotes() {
  [...dirty].forEach((id) => void flush(id));
}

async function flush(id: string) {
  clearTimeout(timers.get(id));
  timers.delete(id);
  const note = find(id);
  // While a save is running the note stays dirty, and is sent again when that save returns.
  if (!note || !dirty.has(id) || saving.has(id) || isBlank(note)) return;
  const { userId } = state;
  dirty.delete(id);
  saving.add(id);
  set({ save: "saving" });

  const created = isLocal(id) ? await createNote({ title: note.title, body: note.body, thinker: note.thinker }).catch(() => null) : null;
  const res = isLocal(id) ? created : await updateNote(id, notePayload(note)).catch(() => null);
  if (state.userId !== userId) return;
  saving.delete(id);

  if (!res?.ok) {
    dirty.add(id);
    set({ save: "error", saveError: res ? res.error : "Not saved. Check your connection; your next change will try again." });
    return;
  }
  let now = id;
  if (created?.ok) {
    now = created.data.id;
    const { createdAt } = created.data;
    if (dirty.delete(id)) dirty.add(now);
    clearTimeout(timers.get(id));
    timers.delete(id);
    set({
      notes: state.notes.map((n) => (n.id === id ? { ...n, id: now, createdAt } : n)),
      openId: state.openId === id ? now : state.openId,
    });
  }
  touched.set(now, Date.now());
  if (dirty.has(now)) void flush(now);
  else set({ save: "saved" });
}
