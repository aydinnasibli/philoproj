"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { PenLine } from "lucide-react";
import { createNote } from "@/app/my-notes/actions";
import { useAuthModal } from "@/components/auth/AuthModal";
import { formGhostButton, solidButton } from "@/components/home/parts";
import { readOwner } from "@/components/reader/reading-place";

/** Writes a note about a thinker, or at a station of a path, in a pop-up, so the reader stays on the page. */
export default function AddNote({ thinker, path, title = "", className }: {
  thinker?: { slug: string; name: string };
  path?: { slug: string; title: string };
  /** What the note is called to begin with. */
  title?: string;
  className: string;
}) {
  const { isSignedIn } = useAuth();
  const openAuth = useAuthModal();
  const headingId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [body, setBody] = useState("");
  const [state, setState] = useState<"idle" | "saving" | { saved: string } | { error: string }>("idle");
  const saved = typeof state === "object" && "saved" in state ? state.saved : null;
  const subject = thinker?.name ?? title;
  const filed = [thinker?.name, path && `the path ${path.title}`].filter(Boolean).join(" and ");

  const open = () => {
    if (!isSignedIn) return openAuth(readOwner() ? "sign-in" : "sign-up");
    if (saved) setState("idle");
    dialog.current?.showModal();
  };
  const save = async () => {
    setState("saving");
    const res = await createNote({ title, body: body.trim(), thinker: thinker?.slug ?? null, path: path?.slug ?? null }).catch(() => null);
    if (!res?.ok) return setState({ error: res ? res.error : "Not saved. Check your connection and try again." });
    setBody("");
    setState({ saved: res.data.id });
  };

  return (
    <>
      <button type="button" className={className} onClick={open}>
        <PenLine size={16} strokeWidth={1.6} aria-hidden="true" />
        Add a note<span className="sr-only"> on {subject}</span>
      </button>
      {/* Words not saved yet stay in the box when it is closed and opened again. */}
      <dialog
        ref={dialog}
        aria-labelledby={headingId}
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
        className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-[4px] border border-zinc-950/12 bg-stone-50 p-0 text-zinc-950 shadow-[0_24px_80px_rgba(9,9,11,0.25)] backdrop:bg-zinc-950/35 dark:border-stone-50/12 dark:bg-stone-900 dark:text-stone-50"
      >
        <div className="px-[clamp(20px,5vw,32px)] py-[26px] font-serif text-lg leading-normal">
          <h2 id={headingId} className="m-0 mb-4 text-[26px] font-medium italic leading-[1.15]">
            {saved ? "Saved to My Notes" : `A note on ${subject}`}
          </h2>
          {saved ? (
            <p className="m-0 mb-4">
              It is filed under {filed}.{" "}
              <Link href={`/my-notes?note=${saved}`} className="text-inherit underline underline-offset-4">Open it in My Notes</Link>
            </p>
          ) : (
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-labelledby={headingId}
              placeholder="What do you want to remember?"
              maxLength={200_000}
              autoFocus
              className="mb-4 block min-h-40 w-full resize-y rounded-[2px] border border-zinc-950/18 bg-transparent px-3.5 py-3 leading-[1.55] text-inherit outline-0 focus:border-zinc-950/55 dark:border-stone-50/18 dark:focus:border-stone-50/55"
            />
          )}
          {typeof state === "object" && "error" in state && <p role="alert" className="m-0 mb-4">{state.error}</p>}
          <div className="flex flex-wrap gap-2.5">
            {!saved && (
              <button type="button" className={`${solidButton} cursor-pointer disabled:cursor-default disabled:opacity-45`} disabled={!body.trim() || state === "saving"} onClick={save}>
                {state === "saving" ? "Saving…" : "Save note"}
              </button>
            )}
            <button type="button" className={`${formGhostButton} cursor-pointer`} onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
