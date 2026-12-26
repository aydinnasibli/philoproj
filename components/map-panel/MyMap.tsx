"use client";

import { useCallback, useMemo, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { UserRound } from "lucide-react";
import { getMyThinkers } from "@/app/progress/actions";
import SignInButton from "@/components/auth/SignInButton";
import { storedBooks } from "@/components/reader/reading-place";
import { readRecent } from "@/lib/recent";

type State = { status: "off" | "loading" | "failed" } | { status: "on"; slugs: string[] };

/** The thinkers this browser has seen opened (latest first) or read, for a reader without an account. */
const hereOnly = () => [...readRecent().filter((v) => v.kind === "thinker").map((v) => v.slug), ...storedBooks().map((b) => b.split("/")[0])];

/** "My map": lights up the thinkers the reader has opened, read or written about. */
export function useMyMap(nodes: { slug: string }[]) {
  const { isSignedIn } = useAuth();
  const [state, setState] = useState<State>({ status: "off" });

  const toggle = useCallback(() => {
    if (state.status !== "off") return setState({ status: "off" });
    if (!isSignedIn) return setState({ status: "on", slugs: hereOnly() });
    setState({ status: "loading" });
    getMyThinkers()
      .catch(() => null)
      // Turned off again while it was loading: leave it off.
      .then((slugs) => setState((now) => (now.status !== "loading" ? now : slugs ? { status: "on", slugs } : { status: "failed" })));
  }, [state.status, isSignedIn]);

  const { status } = state;
  const slugs = status === "on" && state.status === "on" ? state.slugs : null;
  const known = useMemo(() => {
    const mine = new Set(slugs);
    return new Set(nodes.flatMap((n) => (mine.has(n.slug) ? [n.slug] : [])));
  }, [slugs, nodes]);
  return {
    status,
    signedIn: !!isSignedIn,
    toggle,
    count: known.size,
    total: nodes.length,
    /** The reader's thinkers by slug, or null when the whole map should show as usual. */
    mine: known.size > 0 ? known : null,
    /** The one of them opened last. */
    latest: slugs?.find((s) => known.has(s)) ?? null,
  };
}

export type MyMap = ReturnType<typeof useMyMap>;

export function MyMapButton({ map, className, labelClass }: { map: MyMap; className: string; labelClass?: string }) {
  return (
    <button
      type="button"
      onClick={map.toggle}
      aria-pressed={map.status === "on"}
      className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border font-sans transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-700 dark:focus-visible:outline-zinc-400 ${
        map.status === "on"
          ? "border-transparent bg-zinc-900 text-stone-50 dark:bg-stone-100 dark:text-zinc-950"
          : "border-zinc-950/18 bg-stone-50/90 text-zinc-900 hover:bg-white dark:border-stone-100/18 dark:bg-stone-900/90 dark:text-stone-100 dark:hover:bg-stone-800"
      } ${className}`}
    >
      <UserRound size={15} strokeWidth={1.6} aria-hidden="true" />
      <span className={labelClass}>My map</span>
    </button>
  );
}

/** What My map shows, or what it needs. */
export function MyMapStatus({ map, className = "" }: { map: MyMap; className?: string }) {
  if (map.status === "off") return null;
  return (
    <div
      role="status"
      className={`animate-fade-in w-max max-w-[min(18rem,calc(100vw-2.5rem))] rounded-md border border-zinc-950/12 bg-stone-50/96 px-4 py-3 text-left font-serif text-[15px] italic leading-snug text-zinc-900 shadow-[0_8px_28px_rgba(17,21,26,0.08)] dark:border-stone-100/12 dark:bg-stone-900/96 dark:text-stone-100 ${className}`}
    >
      {map.status === "loading" && "Finding your thinkers…"}
      {map.status === "failed" && "Your map couldn’t be loaded. Try again in a moment."}
      {map.status === "on" &&
        (map.count > 0
          ? <>{map.count} of {map.total} thinkers are on your map<span className="max-md:hidden">: the ones you have opened, read or written about</span>.</>
          : "Nobody is on your map yet. Open a thinker or read a book, and they light up here.")}
      {map.status === "on" && !map.signedIn && (
        <>
          {/* On phones a longer note would cover the thinker in front. */}
          <span className="max-md:hidden"> It is kept in this browser only.</span>
          <SignInButton className="mt-1 flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-sans text-[13px] not-italic underline underline-offset-4">
            Sign in to keep it
          </SignInButton>
        </>
      )}
    </div>
  );
}
