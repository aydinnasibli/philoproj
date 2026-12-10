"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import HeroOverlay, { type HeroStarter } from "./HeroOverlay";
import { markHeroSeen } from "@/app/actions/hero";
import { HERO_CHANGE_EVENT, requestStart } from "@/lib/hero-events";
import { heroSkipped } from "@/lib/hero";

/** How long the title screen takes to fade away over the map (the mockup's .hero transition). */
const LEAVE_MS = 800;

// The page is prerendered with the title screen for everyone, so it renders open while hydrating (matching
// the server HTML, which the pre-paint script has already hidden when needed) and is then removed in the browser.
const noSubscribe = () => () => {};
const openOnServer = () => false;

export default function HeroOverlayClient({ thinkerCount, eraCount, starters }: { thinkerCount: number; eraCount: number; starters: HeroStarter[] }) {
  // open → leaving (fading out over the map) → gone
  const [phase, setPhase] = useState<"open" | "leaving" | "gone">("open");
  const [, startTransition] = useTransition();
  const router = useRouter();
  const rememberedRef = useRef(false);
  const skipped = useSyncExternalStore(noSubscribe, heroSkipped, openOnServer);

  // <html data-hero-skip> is set once per page load. If this mount does open (say /?focus= was loaded,
  // then the reader came back to / without it), clear the stale flag before paint so it isn't hidden.
  useLayoutEffect(() => {
    if (!heroSkipped()) document.documentElement.removeAttribute("data-hero-skip");
  }, []);

  // The cookie is written once the screen has faded: setting it re-renders the page on the server,
  // which would remove the title screen mid-fade.
  const remember = useCallback(() => {
    if (rememberedRef.current) return;
    rememberedRef.current = true;
    startTransition(async () => {
      await markHeroSeen();
    });
  }, []);

  // The map's chrome and the onboarding popup follow the title screen through this event
  // (the popup waits until it is gone).
  useEffect(() => {
    window.dispatchEvent(new Event(HERO_CHANGE_EVENT));
  }, [phase, skipped]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => {
      setPhase("gone");
      remember();
    }, reduce ? 0 : LEAVE_MS);
    return () => clearTimeout(t);
  }, [phase, remember]);

  // slug: a thinker picked under "or start with"; null: the plain "Enter the Network" button.
  function handleEnter(slug: string | null) {
    if (phase !== "open") return;
    setPhase("leaving");
    // Phones show a list instead of the map, so a picked thinker opens their page there.
    if (slug && window.matchMedia("(max-width: 767px)").matches) {
      remember();
      router.push(`/philosophers/${slug}`);
    } else {
      requestStart(slug);
    }
  }

  if (phase === "gone" || (phase === "open" && skipped)) return null;
  return (
    <HeroOverlay
      leaving={phase === "leaving"}
      onEnter={handleEnter}
      thinkerCount={thinkerCount}
      eraCount={eraCount}
      starters={starters}
    />
  );
}
