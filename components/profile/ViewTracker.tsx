"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { trackPhilosopherView } from "@/app/progress/actions";
import { recordVisit } from "@/lib/recent";

// Remembers the visit in this browser for everyone (the home page's "where you left off"), and records a profile
// view on the server for signed-in readers (signed-out visits have nothing to save, so no server call).
export default function ViewTracker({ philosopherId, slug, name }: { philosopherId: string; slug: string; name: string }) {
  const { isSignedIn } = useAuth();
  const tracked = useRef(false);

  useEffect(() => {
    recordVisit("thinker", slug, name);
  }, [slug, name]);

  useEffect(() => {
    if (!isSignedIn || tracked.current) return;
    tracked.current = true;
    trackPhilosopherView(philosopherId, slug).catch(() => {});
  }, [isSignedIn, philosopherId, slug]);

  return null;
}
