"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";
import { trackPhilosopherView } from "@/app/progress/actions";

// Records a profile view for signed-in readers (signed-out visits have nothing to save, so no server call).
export default function ViewTracker({ philosopherId, slug }: { philosopherId: string; slug: string }) {
  const { isSignedIn } = useAuth();
  const tracked = useRef(false);

  useEffect(() => {
    if (!isSignedIn || tracked.current) return;
    tracked.current = true;
    trackPhilosopherView(philosopherId, slug).catch(() => {});
  }, [isSignedIn, philosopherId, slug]);

  return null;
}
