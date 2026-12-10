// Runs in the browser before the app hydrates (Next.js ≥ 15.3).
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const host = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");

if (key) {
  posthog.init(key, {
    // Same-origin proxy (see rewrites in next.config.ts) so ad blockers don't drop events.
    api_host: "/ingest",
    ui_host: host.replace(".i.posthog.com", ".posthog.com"),
    defaults: "2026-08-30",
    // No cookies or storage until the visitor accepts the cookie banner;
    // if they decline, PostHog still counts them with a cookieless hash.
    cookieless_mode: "on_reject",
    capture_exceptions: true,
  });
}
