import "server-only";
import { PostHog } from "posthog-node";

let client: PostHog | null = null;

/** Server-side PostHog client, or null when PostHog isn't configured. */
export function getPostHogServer(): PostHog | null {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return null;
  if (!client) {
    client = new PostHog(key, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com",
      // Serverless functions are short-lived: send right away instead of batching.
      flushAt: 1,
      flushInterval: 0,
    });
  }
  return client;
}

/**
 * Report a server-side error to PostHog error tracking (and the function logs).
 * Never throws — error reporting must not break the request.
 */
export async function captureServerError(
  error: unknown,
  context: Record<string, unknown> = {},
  distinctId?: string,
): Promise<void> {
  console.error("[server error]", context, error);
  try {
    await getPostHogServer()?.captureExceptionImmediate(error, { distinctId, properties: context });
  } catch {
    // Ignore reporting failures.
  }
}
