"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type Ref } from "react";
import { useAuth } from "@clerk/nextjs";
import { ArrowLeft, Plus, Search, X } from "lucide-react";
import SignInButton from "@/components/auth/SignInButton";
import type { Note } from "@/components/my-notes/types";
import { byPinThenNewest, dayMonth, plain } from "@/components/my-notes/utils";
import { closeNote, editNote, flushNotes, getNotes, getServerNotes, hasUnsaved, loadNotes, openNote, startNote, subscribeNotes } from "./notes-store";

/** My Notes beside the book: the list, and one note to write in while reading. Edits save themselves. */
export default function NotesPanel({ thinker, source, titleRef, onClose }: {
  thinker: { slug: string; name: string };
  /** "Critique of Pure Reason, Introduction": what a new note is called to begin with. */
  source: string;
  titleRef: Ref<HTMLHeadingElement>;
  onClose: () => void;
}) {
  const { isLoaded, userId } = useAuth();
  const { notes, load, openId, save, saveError } = useSyncExternalStore(subscribeNotes, getNotes, getServerNotes);
  const [scope, setScope] = useState<"thinker" | "all">("thinker");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (userId) void loadNotes(userId);
  }, [userId]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flushNotes();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (hasUnsaved()) e.preventDefault();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onLeave);
      flushNotes();
    };
  }, []);

  const open = userId ? notes.find((n) => n.id === openId) : undefined;
  const mine = notes.filter((n) => n.thinker === thinker.slug);
  const q = query.trim().toLowerCase();
  const shown = (scope === "thinker" ? mine : notes)
    .filter((n) => !q || `${n.title} ${plain(n.body)}`.toLowerCase().includes(q))
    .sort(byPinThenNewest);

  return (
    <>
      <div className="nh">
        {open ? (
          <button type="button" className="rdr-ctl" onClick={closeNote}>
            <ArrowLeft size={17} strokeWidth={1.4} aria-hidden="true" />
            All notes
          </button>
        ) : null}
        <h2 ref={titleRef} tabIndex={-1} className={open ? "sr-only" : undefined}>My Notes</h2>
        <span className="sp" />
        {userId && (
          <button type="button" className="rdr-ctl" onClick={() => startNote(source, thinker.slug)}>
            <Plus size={18} strokeWidth={1.4} aria-hidden="true" />
            New note
          </button>
        )}
        <button type="button" className="rdr-ctl" aria-label="Close notes" onClick={onClose}>
          <X size={19} strokeWidth={1.4} aria-hidden="true" />
        </button>
      </div>

      {!isLoaded ? (
        <div className="nb">
          <p className="none" role="status">Opening your notes…</p>
        </div>
      ) : !userId ? (
        <div className="nb">
          <p className="none">Sign in to write notes beside the book. They are kept in My Notes, under {thinker.name}.</p>
          <SignInButton className="btn primary">Sign in</SignInButton>
        </div>
      ) : open ? (
        <div className="ne">
          <input value={open.title} onChange={(e) => editNote(open.id, { title: e.target.value })} placeholder="Untitled" aria-label="Title" maxLength={500} autoComplete="off" />
          <textarea
            value={open.body}
            onChange={(e) => editNote(open.id, { body: e.target.value })}
            placeholder="Write as you read. Select words in the book to add them here."
            aria-label="Your note"
            maxLength={200_000}
          />
          <div className="nf">
            <span role="status">{save === "saving" ? "Saving…" : save === "saved" ? "Saved" : save === "error" ? saveError : ""}</span>
            <Link href={open.id.startsWith("new-") ? "/my-notes" : `/my-notes?note=${open.id}`}>Open in My Notes</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="nt">
            <div role="group" aria-label="Show">
              <button type="button" aria-pressed={scope === "thinker"} title={thinker.name} onClick={() => setScope("thinker")}>
                This thinker{mine.length > 0 && ` · ${mine.length}`}
              </button>
              <button type="button" aria-pressed={scope === "all"} onClick={() => setScope("all")}>
                All{notes.length > 0 && ` · ${notes.length}`}
              </button>
            </div>
            <label>
              <Search size={15} strokeWidth={1.5} aria-hidden="true" />
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search" aria-label="Search your notes" />
            </label>
          </div>
          <div className="nb">
            {load === "error" ? (
              <p className="none" role="alert">
                Your notes could not be loaded. <button type="button" onClick={() => void loadNotes(userId)}>Try again</button>
              </p>
            ) : load === "loading" ? (
              <p className="none" role="status">Opening your notes…</p>
            ) : shown.length ? (
              <ul>
                {shown.map((n) => (
                  <li key={n.id}>
                    <NoteRow note={n} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="none">
                {q ? "No note has these words." : scope === "thinker" ? `Nothing about ${thinker.name} yet. Start a note, or select words in the book to save them.` : "No notes yet. Start one, or select words in the book to save them."}
              </p>
            )}
          </div>
        </>
      )}
    </>
  );
}

function NoteRow({ note }: { note: Note }) {
  return (
    <button type="button" className="row" onClick={() => openNote(note.id)}>
      <small>
        {dayMonth(note.createdAt)}
        {note.pinned && " · Pinned"}
      </small>
      <b>{note.title || "Untitled"}</b>
      <span>{plain(note.body.slice(0, 400))}</span>
    </button>
  );
}
