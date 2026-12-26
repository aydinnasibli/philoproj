import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { updateNote } from "@/app/my-notes/actions";
import type { Note, NotePath, NoteThinker } from "./types";
import { Portrait } from "./Portrait";
import { Prose } from "./Prose";
import { BUILT_IN_TAGS, byPinThenNewest, dayMonth, fullDate, genId, notePayload, plural, timeAgo, wc } from "./utils";

type SaveState = "idle" | "saving" | "saved" | "error";

/** One note, opened under the portrait of the thinker it is filed under, with the path it belongs to. Edits save themselves. */
export function NotePage({ note, notes, thinkers, thinkerList, paths, customTags, onChange, onOpen, onClose, onDelete }: {
  note: Note;
  notes: Note[];
  thinkers: Map<string, NoteThinker>;
  /** Every thinker, by name, for "Filed under". */
  thinkerList: NoteThinker[];
  paths: Map<string, NotePath>;
  customTags: string[];
  onChange: (n: Note) => void;
  onOpen: (id: string) => void;
  onClose: () => void;
  onDelete: () => void;
}) {
  const t = note.thinker ? thinkers.get(note.thinker) : undefined;
  const path = note.path ? paths.get(note.path) : undefined;
  const [mode, setMode] = useState<"read" | "write">(() => (note.title || note.body ? "read" : "write"));
  const [focus, setFocus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [save, setSave] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState("");
  const [pencil, setPencil] = useState("");
  const [, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Note | null>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const flush = useCallback((n: Note) => {
    pending.current = null;
    startTransition(async () => {
      setSave("saving");
      const res = await updateNote(n.id, notePayload(n)).catch(() => null);
      if (res?.ok) {
        setSave("saved");
        setTimeout(() => setSave((s) => (s === "saved" ? "idle" : s)), 1800);
      } else {
        setSaveError(res ? res.error : "Not saved. Check your connection; your next change will try again.");
        setSave("error");
      }
    });
  }, []);

  const change = useCallback((patch: Partial<Note>, wait = 600) => {
    const next = { ...note, ...patch, updatedAt: Date.now() };
    onChange(next);
    pending.current = next;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(next), wait);
  }, [note, onChange, flush]);

  // Save what is still waiting when the note is left or switched.
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (pending.current) updateNote(pending.current.id, notePayload(pending.current)).catch(() => {});
  }, [note.id]);

  useLayoutEffect(() => {
    const b = bodyRef.current;
    if (!b) return;
    b.style.height = "auto";
    b.style.height = `${b.scrollHeight}px`;
  }, [note.body, mode]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (focus) setFocus(false);
      else if (confirmDelete) setConfirmDelete(false);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [focus, confirmDelete]);

  const connected = useMemo(() => {
    const ids = new Set([...note.links, ...notes.filter((n) => n.links.includes(note.id)).map((n) => n.id)]);
    return notes.filter((n) => ids.has(n.id));
  }, [note, notes]);
  const linkable = useMemo(
    () => notes.filter((n) => n.id !== note.id && !note.links.includes(n.id)).sort(byPinThenNewest),
    [note, notes],
  );
  const kinds = [...new Set([...BUILT_IN_TAGS, ...customTags, ...note.tags])];
  const words = wc(note.body);

  function writeMode(m: "read" | "write") {
    setMode(m);
    if (m === "write") requestAnimationFrame(() => bodyRef.current?.focus());
  }

  function remove() {
    if (timer.current) clearTimeout(timer.current);
    pending.current = null;
    onDelete();
  }

  function addPencil(e: { preventDefault: () => void }) {
    e.preventDefault();
    const text = pencil.trim();
    if (!text) return;
    change({ marginalia: [...note.marginalia, { id: genId(), text, createdAt: Date.now() }] }, 0);
    setPencil("");
  }

  return (
    <div className={focus ? "focus" : undefined} style={{ display: "contents" }}>
      <nav aria-label="Breadcrumb" className="mn-crumbs">
        <a href="/my-notes" onClick={(e) => { e.preventDefault(); onClose(); }}>My Notes</a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{t?.name ?? path?.title ?? "Loose leaves"}</span>
      </nav>

      <div className="mn-tools">
        <button type="button" className="link keep" onClick={onClose}>← All notes</button>
        <span className="sep" aria-hidden="true" />
        <button type="button" className="link" aria-pressed={mode === "read"} onClick={() => writeMode("read")}>Read</button>
        <button type="button" className="link" aria-pressed={mode === "write"} onClick={() => writeMode("write")}>Write</button>
        <span className="sep" aria-hidden="true" />
        <button type="button" className="link" aria-pressed={note.pinned} onClick={() => change({ pinned: !note.pinned }, 0)}>
          {note.pinned ? "Pinned" : "Pin"}
        </button>
        <button type="button" className="link keep" aria-pressed={focus} onClick={() => setFocus((f) => !f)}>
          {focus ? "Leave focus" : "Focus"}
        </button>
        {confirmDelete ? (
          <>
            <span className="say">Delete this note for good?</span>
            <button type="button" className="link" onClick={remove}>Delete</button>
            <button type="button" className="link" onClick={() => setConfirmDelete(false)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="link" onClick={() => setConfirmDelete(true)}>Delete</button>
        )}
        <span className="say keep" role="status">
          {save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "error" ? saveError : ""}
        </span>
      </div>

      <div className="mn-hero">
        <Portrait thinker={t} frame="pic" sizes="(min-width: 901px) 34vw, 300px" alt={t ? t.name : ""} />
        <div>
          <div className="cz">{t ? `A note on ${t.name} · ${t.years}` : path ? `From the path ${path.title}` : "A loose leaf"}</div>
          {t?.quote ? (
            <blockquote className="mn-epi">
              <p>“{t.quote}”</p>
              <cite>{t.name}</cite>
            </blockquote>
          ) : (
            <div style={{ height: 22 }} />
          )}

          {mode === "write" ? (
            <>
              <input className="ti" value={note.title} onChange={(e) => change({ title: e.target.value })} placeholder="Untitled" aria-label="Title" maxLength={500} />
              <textarea
                ref={bodyRef}
                className="bo"
                value={note.body}
                onChange={(e) => change({ body: e.target.value })}
                aria-label="Your note"
                placeholder="Write freely. *italic*, **bold**, > a quotation, [[Another note]]"
              />
            </>
          ) : (
            <>
              <h1 className="ti">{note.title || "Untitled"}</h1>
              <Prose text={note.body} notes={notes} onOpen={onOpen} />
            </>
          )}
          <p className="meta">
            {plural(words, "word", "words")} · written {fullDate(note.createdAt)}
            {note.updatedAt - note.createdAt > 60_000 && ` · changed ${timeAgo(note.updatedAt)}`}
          </p>

          <div className="mn-acts">
            {t && (
              <>
                <Link className="ghost" href={`/philosophers/${t.slug}`}>Open {t.call}’s page</Link>
                <Link className="ghost" href={`/dialogue?with=${encodeURIComponent(t.slug)}&q=${encodeURIComponent(note.title)}`}>
                  Ask {t.call} about this
                </Link>
              </>
            )}
            {path && <Link className="ghost" href={`/paths/${path.slug}`}>Open the path</Link>}
            <label>
              Filed under
              <select value={t ? t.slug : ""} onChange={(e) => change({ thinker: e.target.value || null }, 0)}>
                <option value="">No one in particular</option>
                {thinkerList.map((x) => <option key={x.slug} value={x.slug}>{x.name}</option>)}
              </select>
            </label>
            <label>
              Path
              <select value={path ? path.slug : ""} onChange={(e) => change({ path: e.target.value || null }, 0)}>
                <option value="">No path</option>
                {[...paths.values()].map((x) => <option key={x.slug} value={x.slug}>{x.title}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="mn-below">
        <section aria-labelledby="mn-pencil">
          <div className="sech"><h2 id="mn-pencil">Pencilled in</h2><span className="rule" /></div>
          {note.marginalia.length ? (
            <ul className="mn-margs">
              {note.marginalia.map((m) => (
                <li key={m.id}>
                  {m.text}
                  <small>{dayMonth(m.createdAt)}</small>
                  <button type="button" className="x" aria-label="Remove this pencil note" onClick={() => change({ marginalia: note.marginalia.filter((x) => x.id !== m.id) }, 0)}>×</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="quiet">Nothing pencilled in yet.</p>
          )}
          <form className="mn-mform" onSubmit={addPencil}>
            <textarea
              rows={2}
              value={pencil}
              maxLength={2000}
              onChange={(e) => setPencil(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) addPencil(e); }}
              placeholder="Add a pencil note"
              aria-label="Add a pencil note"
            />
            <button type="submit" className="link">Add</button>
          </form>
        </section>

        <section aria-labelledby="mn-kin">
          <div className="sech"><h2 id="mn-kin">Connected notes</h2><span className="rule" /></div>
          {connected.length ? (
            <ul className="mn-kin">
              {connected.map((x) => (
                <li key={x.id}>
                  <Portrait thinker={x.thinker ? thinkers.get(x.thinker) : undefined} frame="face" sizes="34px" className="sm" />
                  <button type="button" className="open" onClick={() => onOpen(x.id)}>{x.title || "Untitled"}</button>
                  {note.links.includes(x.id) && (
                    <button type="button" className="x" aria-label={`Unlink ${x.title || "this note"}`} onClick={() => change({ links: note.links.filter((l) => l !== x.id) }, 0)}>×</button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="quiet">Nothing connected yet.</p>
          )}
          {linkable.length > 0 && (
            <select className="pick" value="" aria-label="Link another note" onChange={(e) => e.target.value && change({ links: [...note.links, e.target.value] }, 0)}>
              <option value="">Link another note…</option>
              {linkable.map((x) => <option key={x.id} value={x.id}>{x.title || "Untitled"}</option>)}
            </select>
          )}
        </section>

        <section aria-labelledby="mn-kind">
          <div className="sech"><h2 id="mn-kind">Kind of note</h2><span className="rule" /></div>
          <div className="mn-tags">
            {kinds.map((k) => {
              const on = note.tags.includes(k);
              return (
                <button key={k} type="button" aria-pressed={on} onClick={() => change({ tags: on ? note.tags.filter((x) => x !== k) : [...note.tags, k] }, 0)}>
                  {k}
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
