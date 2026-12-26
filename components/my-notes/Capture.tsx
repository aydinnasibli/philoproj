import { useEffect, useRef, useState } from "react";
import type { NotePath, NoteThinker } from "./types";

export type Draft = { title: string; body: string; thinker: string | null; path: string | null };

/** The new-note sheet: a title, the note, who it is about and the path it belongs to. ⌘/Ctrl+Enter saves, Esc closes. */
export function Capture({ initial, thinkerList, pathList, placeholder, onSave, onClose }: {
  initial: Draft;
  thinkerList: NoteThinker[];
  pathList: NotePath[];
  placeholder: string;
  /** Resolves when the note exists, or with a message to show when it was refused; rejects on failure. */
  onSave: (d: Draft) => Promise<string | void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const sheetRef = useRef<HTMLFormElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    opener.current = document.activeElement;
    bodyRef.current?.focus();
    const back = opener.current;
    return () => { if (back instanceof HTMLElement) back.focus(); };
  }, []);

  async function save() {
    if (busy) return;
    const d = { ...draft, title: draft.title.trim(), body: draft.body.trim() };
    if (!d.title && !d.body) return onClose();
    setBusy(true);
    setError("");
    const refused = await onSave(d).catch(() => "The note could not be saved. Check your connection and try again.");
    if (refused) {
      setError(refused);
      setBusy(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") { e.stopPropagation(); onClose(); }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); void save(); }
    // Keep Tab inside the sheet.
    if (e.key === "Tab" && sheetRef.current) {
      const f = sheetRef.current.querySelectorAll<HTMLElement>("input, textarea, select, button");
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }

  return (
    <div className="mn mn-cap" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form
        ref={sheetRef}
        className="mn-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="mn-cap-t"
        onKeyDown={onKeyDown}
        onSubmit={(e) => { e.preventDefault(); void save(); }}
      >
        <div className="cz" id="mn-cap-t">A new note</div>
        <input
          className="ti"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          placeholder="Title (optional)"
          aria-label="Title"
          maxLength={500}
          autoComplete="off"
        />
        <textarea
          ref={bodyRef}
          value={draft.body}
          onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          placeholder={placeholder}
          aria-label="Your note"
        />
        <label>
          About
          <select value={draft.thinker ?? ""} onChange={(e) => setDraft({ ...draft, thinker: e.target.value || null })}>
            <option value="">No one in particular</option>
            {thinkerList.map((t) => <option key={t.slug} value={t.slug}>{t.name}</option>)}
          </select>
        </label>
        <label>
          Path
          <select value={draft.path ?? ""} onChange={(e) => setDraft({ ...draft, path: e.target.value || null })}>
            <option value="">No path</option>
            {pathList.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </select>
        </label>
        {error && <p className="err" role="alert">{error}</p>}
        <div className="row">
          <span className="hint">⌘ Enter to save · Esc to close</span>
          <button type="button" className="link" onClick={onClose}>Cancel</button>
          <button type="submit" className="ink" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
