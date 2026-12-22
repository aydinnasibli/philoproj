"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { PenLine } from "lucide-react";
import { createNote } from "@/app/my-notes/actions";
import { useAuthModal } from "@/components/auth/AuthModal";
import { readOwner } from "@/components/reader/reading-place";

/** Writes a note about the thinker in a pop-up, so the reader stays on the page. */
export default function AddNote({ slug, name }: { slug: string; name: string }) {
  const { isSignedIn } = useAuth();
  const openAuth = useAuthModal();
  const dialog = useRef<HTMLDialogElement>(null);
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "saving" | { saved: string } | { error: string }>("idle");
  const saved = typeof state === "object" && "saved" in state ? state.saved : null;

  const open = () => {
    if (!isSignedIn) return openAuth(readOwner() ? "sign-in" : "sign-up");
    if (saved) setState("idle");
    dialog.current?.showModal();
  };
  const save = async () => {
    setState("saving");
    const res = await createNote({ title: "", body: body.trim(), thinker: slug }).catch(() => null);
    if (!res?.ok) return setState({ error: res ? res.error : "Not saved. Check your connection and try again." });
    setBody("");
    setState({ saved: res.data.id });
  };

  return (
    <>
      <button type="button" className="btn ghost" onClick={open}>
        <PenLine size={16} strokeWidth={1.6} aria-hidden="true" />
        Add a note
      </button>
      {/* Words not saved yet stay in the box when it is closed and opened again. */}
      <dialog ref={dialog} className="tp-note" aria-labelledby="tp-note-h" onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
        <div>
          <h2 id="tp-note-h">{saved ? "Saved to My Notes" : `A note on ${name}`}</h2>
          {saved ? (
            <p>It is filed under {name}. <Link href={`/my-notes?note=${saved}`}>Open it in My Notes</Link></p>
          ) : (
            <textarea value={body} onChange={(e) => setBody(e.target.value)} aria-labelledby="tp-note-h" placeholder="What do you want to remember?" maxLength={200_000} autoFocus />
          )}
          {typeof state === "object" && "error" in state && <p role="alert">{state.error}</p>}
          <div className="tp-note-acts">
            {!saved && (
              <button type="button" className="btn primary" disabled={!body.trim() || state === "saving"} onClick={save}>
                {state === "saving" ? "Saving…" : "Save note"}
              </button>
            )}
            <button type="button" className="btn ghost" onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
