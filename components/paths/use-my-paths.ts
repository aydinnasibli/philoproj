"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { getMyPaths } from "@/app/progress/actions";
import type { StartedPath } from "@/lib/paths";

/** The paths the signed-in reader has started, the one read last first; null until they are known, and signed out. */
export function useMyPaths(): StartedPath[] | null {
  const { userId } = useAuth();
  const [mine, setMine] = useState<{ userId: string; paths: StartedPath[] } | null>(null);

  // Next keeps a visited page alive and runs its effects again when it is shown, so coming back from a path
  // fetches what was marked there.
  useEffect(() => {
    if (!userId) return;
    let live = true;
    getMyPaths().then((paths) => live && paths && setMine({ userId, paths }), () => {});
    return () => {
      live = false;
    };
  }, [userId]);

  return mine && mine.userId === userId ? mine.paths : null;
}
