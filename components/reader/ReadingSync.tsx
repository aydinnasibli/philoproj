"use client";

import { useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { readRecent } from "@/lib/recent";
import { absorb, collect, forget, hasUnsynced, readOwner, setOwner, settle, subscribePlace, type SyncState } from "./reading-place";

const PUSH_EVERY = 15_000;
const PULL_EVERY = 5 * 60_000;
/** Browsers refuse a keepalive request over 64 KB. */
const KEEPALIVE_BYTES = 60_000;
const BOOKS = 150;
const HIGHLIGHTS = 400;

async function post(state: SyncState, thinkers: string[], pull: boolean): Promise<SyncState | null> {
  const body = JSON.stringify({ ...state, thinkers, pull });
  const res = await fetch("/api/reading", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: new Blob([body]).size < KEEPALIVE_BYTES,
  });
  if (!res.ok) throw new Error(`Reading sync failed: ${res.status}`);
  return pull ? ((await res.json()) as SyncState) : null;
}

/**
 * Keeps this browser's reading level with the signed-in account. The first sign-in here brings along what was
 * read before it; another account signing in, or signing out, clears the copy first, so two people sharing a
 * browser never mix.
 */
export default function ReadingSync() {
  const { isLoaded, userId } = useAuth();

  useEffect(() => {
    if (!isLoaded) return;
    const owner = readOwner();
    if (!userId) {
      // Changes that never reached the account stay, for when its reader is back.
      if (owner && !hasUnsynced()) forget();
      return;
    }
    if (owner && owner !== userId) forget();

    let first = owner !== userId;
    let live = true;
    let busy = false;
    let again = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pulledAt = 0;

    const sync = async (pull: boolean) => {
      clearTimeout(timer);
      timer = undefined;
      if (busy) {
        again = true;
        return;
      }
      busy = true;
      try {
        const { state, sent } = collect(first);
        const thinkers = first ? readRecent().filter((v) => v.kind === "thinker" && /^[a-z0-9-]+$/.test(v.slug)).map((v) => v.slug).slice(0, 200) : [];
        const rounds = Math.max(1, Math.ceil(state.books.length / BOOKS), Math.ceil(state.highlights.length / HIGHLIGHTS));
        let theirs: SyncState | null = null;
        for (let i = 0; i < rounds; i++) {
          const part = {
            books: state.books.slice(i * BOOKS, (i + 1) * BOOKS),
            highlights: state.highlights.slice(i * HIGHLIGHTS, (i + 1) * HIGHLIGHTS),
            prefs: i === 0 ? state.prefs : null,
          };
          theirs = await post(part, i === 0 ? thinkers : [], pull && i === rounds - 1);
          if (!live) return;
        }
        settle(sent);
        setOwner(userId);
        first = false;
        if (theirs) {
          absorb(theirs);
          pulledAt = Date.now();
        }
      } catch {
        // Offline or refused: everything stays marked as unsent, and goes with the next change or visit.
      } finally {
        busy = false;
        if (again && live) {
          again = false;
          schedule();
        }
      }
    };
    const schedule = () => {
      if (!timer && hasUnsynced()) timer = setTimeout(() => void sync(first), PUSH_EVERY);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (hasUnsynced()) void sync(false);
      } else if (Date.now() - pulledAt > PULL_EVERY) void sync(true);
    };

    void sync(true);
    const unsubscribe = subscribePlace(schedule);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      live = false;
      clearTimeout(timer);
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isLoaded, userId]);

  return null;
}
