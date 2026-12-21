import type { Instrumentation } from "next";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Skip during the production build's data-collection phase; validate at real boot.
    if (process.env.NEXT_PHASE !== "phase-production-build") {
      const { validateEnv } = await import("./lib/env");
      validateEnv();
    }
  }
}

/** Sends uncaught server errors (render, route handlers, server actions) to PostHog. */
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // A reached rate limit is expected, not a bug; reporting it would let a script flood error tracking.
  if (err instanceof Error && err.name === "RateLimitError") return;

  // Tie the error to the visitor when they have a PostHog cookie (only after consent).
  let distinctId: string | undefined;
  const cookieHeader = request.headers.cookie;
  const cookie = Array.isArray(cookieHeader) ? cookieHeader.join("; ") : cookieHeader;
  const match = cookie?.match(/ph_phc_[^=]*_posthog=([^;]+)/);
  if (match?.[1]) {
    try {
      distinctId = JSON.parse(decodeURIComponent(match[1])).distinct_id;
    } catch {
      // Malformed cookie — report anonymously.
    }
  }

  const { captureServerError } = await import("./lib/posthog-server");
  await captureServerError(
    err,
    {
      path: request.path,
      method: request.method,
      routerKind: context.routerKind,
      routePath: context.routePath,
      routeType: context.routeType,
    },
    distinctId,
  );
};
