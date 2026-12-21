"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { SetActiveNavigate } from "@clerk/nextjs/types";

/** The page a Google sign-in left from, so /sso-callback can send the reader back to it. */
export const RETURN_KEY = "nousophia:auth-return";

export function currentPath(): string {
  return window.location.pathname + window.location.search;
}

/** After sign-in the reader stays on the page they were reading; it re-renders with their account. */
export function useFinishAuth(onDone: () => void): SetActiveNavigate {
  const router = useRouter();
  return useCallback<SetActiveNavigate>(
    ({ decorateUrl }) => {
      // decorateUrl may return an absolute Clerk URL (Safari cookie refresh) that needs a full page load.
      const url = decorateUrl(currentPath());
      if (url.startsWith("http")) {
        window.location.href = url;
        return;
      }
      onDone();
      router.refresh();
    },
    [onDone, router],
  );
}
