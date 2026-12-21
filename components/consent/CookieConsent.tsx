"use client";

import Link from "next/link";
import posthog from "posthog-js";
import { useEffect, useSyncExternalStore } from "react";

/** Sent by the "Cookie settings" buttons (CookieSettingsButton.tsx), which stay free of PostHog themselves. */
const REOPEN_EVENT = "nousophia:cookie-settings";

type ConsentStatus = "granted" | "denied" | "pending";

const enabled = Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function getSnapshot(): ConsentStatus {
  return enabled ? posthog.get_explicit_consent_status() : "granted";
}

// The server never knows the visitor's choice; render nothing until hydrated.
function getServerSnapshot(): ConsentStatus {
  return "granted";
}

function choose(accept: boolean) {
  if (accept) posthog.opt_in_capturing();
  else posthog.opt_out_capturing();
  listeners.forEach((l) => l());
}

/** Forgets the visitor's choice so the banner asks again: taking consent back has to be as easy as giving it. */
function reopenCookieChoice() {
  if (!enabled) return;
  posthog.clear_opt_in_out_capturing();
  listeners.forEach((l) => l());
}

export default function CookieConsent() {
  const status = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    window.addEventListener(REOPEN_EVENT, reopenCookieChoice);
    return () => window.removeEventListener(REOPEN_EVENT, reopenCookieChoice);
  }, []);
  if (status !== "pending") return null;

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-3 z-[60] bottom-[calc(4.5rem+env(safe-area-inset-bottom))] md:bottom-4 md:left-auto md:right-4 md:flex md:max-w-[34rem] md:items-center md:gap-4 md:py-2.5 md:pr-2.5 md:pl-4 bg-stone-50 dark:bg-stone-900 border border-zinc-950/10 dark:border-stone-100/10 shadow-lg rounded-sm p-4"
    >
      <p className="font-sans text-sm leading-relaxed md:leading-snug md:text-[13px] text-zinc-800 dark:text-stone-300 m-0">
        May we use analytics cookies? They tell us which pages are read and let us replay visits to fix what
        breaks. Your notes and dialogues are never recorded, and the site works the same if you decline.{" "}
        <Link href="/privacy#analytics" className="underline underline-offset-2">Privacy policy</Link>
      </p>
      <div className="flex gap-2 mt-3 md:mt-0 md:flex-none">
        <button
          type="button"
          onClick={() => choose(true)}
          className="min-h-11 flex-1 md:flex-none px-4 font-sans text-sm font-medium bg-zinc-950 text-stone-50 dark:bg-stone-100 dark:text-zinc-950 rounded-sm cursor-pointer hover:bg-zinc-800 dark:hover:bg-white transition-colors"
        >
          Accept
        </button>
        <button
          type="button"
          onClick={() => choose(false)}
          className="min-h-11 flex-1 md:flex-none px-4 font-sans text-sm font-medium border border-zinc-950/20 dark:border-stone-100/20 text-zinc-900 dark:text-stone-200 rounded-sm cursor-pointer hover:bg-zinc-950/5 dark:hover:bg-stone-100/5 transition-colors"
        >
          Decline
        </button>
      </div>
    </div>
  );
}
