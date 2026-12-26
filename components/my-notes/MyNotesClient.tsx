"use client";

import Link from "next/link";
import SignInButton from "@/components/auth/SignInButton";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { createNote, deleteNote, listNotes } from "@/app/my-notes/actions";
import type { Note, NotePath, NoteThinker } from "./types";
import { Capture, type Draft } from "./Capture";
import { NotePage } from "./NotePage";
import { NotesIndex, type Shelving } from "./NotesIndex";
import { getPrompt } from "./utils";
import "./my-notes.css";

const noteFromUrl = () => new URLSearchParams(window.location.search).get("note");

/**
 * My Notes: every note filed under the thinker it is about, or by the path it was written on. The open note lives in ?note=<id>,
 * pushed with the History API, so Back closes it.
 */
export default function MyNotesClient({ isAuthenticated, initialNotes, thinkerList, pathList, customTags, initialNoteId, startDraft }: {
  isAuthenticated: boolean;
  initialNotes: Note[];
  thinkerList: NoteThinker[];
  pathList: NotePath[];
  customTags: string[];
  initialNoteId: string | null;
  /** Opens the new-note sheet on arrival (from a thinker's "Add a note"). */
  startDraft: Draft | null;
}) {
  const [notes, setNotes] = useState(initialNotes);
  const [openId, setOpenId] = useState<string | null>(initialNoteId);
  const [search, setSearch] = useState("");
  const [by, setBy] = useState<Shelving>("thinker");
  const [who, setWho] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(startDraft);
  const [failed, setFailed] = useState("");
  const [, startTransition] = useTransition();
  const thinkers = useMemo(() => new Map(thinkerList.map((t) => [t.slug, t])), [thinkerList]);
  const paths = useMemo(() => new Map(pathList.map((p) => [p.slug, p])), [pathList]);
  const prompt = useMemo(() => getPrompt(), []);

  useEffect(() => {
    const fn = () => setOpenId(noteFromUrl());
    window.addEventListener("popstate", fn);
    return () => window.removeEventListener("popstate", fn);
  }, []);

  // Next keeps this page alive while it is hidden, and notes can change beside a book meanwhile: fetch them
  // again when it is shown again, unless something was edited here before they arrived.
  const latest = useRef(notes);
  useEffect(() => { latest.current = notes; }, [notes]);
  const shown = useRef(false);
  useEffect(() => {
    if (!isAuthenticated) return;
    if (!shown.current) {
      shown.current = true;
      return;
    }
    const before = latest.current;
    listNotes().then((fresh) => setNotes((p) => (p === before ? fresh : p)), () => {});
  }, [isAuthenticated]);

  const open = useCallback((id: string) => {
    window.history.pushState(null, "", `/my-notes?note=${id}`);
    setOpenId(id);
    window.scrollTo(0, 0);
  }, []);

  const close = useCallback(() => {
    window.history.pushState(null, "", "/my-notes");
    setOpenId(null);
  }, []);

  // N starts a new note, unless the reader is typing.
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (e.key !== "n" || e.metaKey || e.ctrlKey || e.altKey || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      setDraft((d) => d ?? { title: "", body: "", thinker: null, path: null });
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);

  if (!isAuthenticated) {
    return (
      <div className="mn min-h-page page-container pb-24">
        <header className="mn-head" style={{ paddingTop: 48 }}>
          <h1>My Notes</h1>
          <div className="sub">Filed under thinkers</div>
          <p>Write as you read. Each note is kept with the thinker it is about, with room in the margin for second thoughts.</p>
        </header>
        <div className="mn-acts">
          <SignInButton className="ink">Sign in to write</SignInButton>
          <Link className="ghost" href="/philosophers">Browse the thinkers</Link>
        </div>
      </div>
    );
  }

  const note = openId ? notes.find((n) => n.id === openId) : undefined;

  // A new note opens under the thinker it was started from; drop ?about= so a reload doesn't start another.
  function closeDraft() {
    setDraft(null);
    const url = new URL(window.location.href);
    if (url.searchParams.has("about") || url.searchParams.has("new")) {
      url.searchParams.delete("about");
      url.searchParams.delete("new");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }

  async function saveDraft(d: Draft): Promise<string | void> {
    const res = await createNote(d);
    if (!res.ok) return res.error;
    const saved = res.data;
    setNotes((p) => [saved, ...p]);
    closeDraft();
    open(saved.id);
  }

  function remove() {
    if (!note) return;
    const gone = note;
    setNotes((p) => p.filter((n) => n.id !== gone.id));
    close();
    startTransition(async () => {
      const res = await deleteNote(gone.id).catch(() => null);
      if (!res?.ok) {
        setNotes((p) => [gone, ...p]);
        setFailed(`“${gone.title || "Untitled"}” could not be deleted. It is back in your notes.${res ? ` ${res.error}` : ""}`);
        setTimeout(() => setFailed(""), 5000);
      }
    });
  }

  return (
    <div className="mn min-h-page page-container pb-24">
      {failed && <p className="meta" role="alert" style={{ paddingTop: 16 }}>{failed}</p>}
      {note ? (
        <NotePage
          key={note.id}
          note={note}
          notes={notes}
          thinkers={thinkers}
          thinkerList={thinkerList}
          paths={paths}
          customTags={customTags}
          onChange={(n) => setNotes((p) => p.map((x) => (x.id === n.id ? n : x)))}
          onOpen={open}
          onClose={close}
          onDelete={remove}
        />
      ) : (
        <NotesIndex
          notes={notes}
          thinkers={thinkers}
          paths={paths}
          by={by}
          setBy={(next) => { setBy(next); setWho(null); }}
          search={search}
          setSearch={setSearch}
          who={who}
          setWho={setWho}
          onOpen={open}
          onNew={() =>
            setDraft({
              title: "",
              body: "",
              thinker: by === "thinker" && who && thinkers.has(who) ? who : null,
              path: by === "path" && who && paths.has(who) ? who : null,
            })
          }
        />
      )}
      {draft && (
        <Capture initial={draft} thinkerList={thinkerList} pathList={pathList} placeholder={prompt} onSave={saveDraft} onClose={closeDraft} />
      )}
    </div>
  );
}
