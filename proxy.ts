import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/my-notes(.*)"]);
const isAdminPage = createRouteMatcher(["/admin(.*)"]);
const isAdminApi = createRouteMatcher(["/api/admin(.*)"]);

/**
 * Clerk's Frontend API domain, read from the publishable key itself
 * (pk_test_/pk_live_ + base64("<domain>$")), so no extra env var is needed:
 * test keys → xxx.clerk.accounts.dev, production keys → clerk.yourdomain.com.
 */
function clerkFrontendApi(): string {
  const encoded = (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "").split("_")[2];
  if (encoded) {
    try {
      const host = atob(encoded).replace(/\$$/, "");
      if (/^[a-z0-9.-]+$/i.test(host)) return `https://${host}`;
    } catch {
      // Malformed key — fall back below.
    }
  }
  return "https://*.clerk.accounts.dev";
}

const clerkFapi = clerkFrontendApi();
// Cloudflare's bot check + Clerk's fraud protection, required by Clerk's CSP guide
// (clerk.com/docs/security/clerk-csp) — same as the xdigitale project.
const clerkProtect = "https://challenges.cloudflare.com https://*.protect.clerk.com";
const isDev = process.env.NODE_ENV === "development";

// CSP note: `script-src` keeps `'unsafe-inline'` deliberately. Dropping it
// requires either per-request nonces — which force every page to render
// dynamically and break static generation / PPR (`cacheComponents`) — or
// hash-based CSP via Next's experimental `sri`, which doesn't cover the inline
// scripts injected by Clerk and would block them. For a statically-rendered app
// this is the documented, accepted approach; XSS risk is mitigated by the tight
// origin allowlist below, the non-script directives (object-src/base-uri/
// frame-ancestors/form-action), and React's auto-escaping.
//
// PostHog is served from our own origin via the /ingest rewrite, so it is
// covered by 'self'.
const csp = [
  "default-src 'self'",
  [
    `script-src 'self' 'unsafe-inline'`,
    isDev ? "'unsafe-eval'" : "",
    clerkFapi,
    clerkProtect,
  ]
    .filter(Boolean)
    .join(" "),
  "style-src 'self' 'unsafe-inline'",
  // Portraits are served from our own origin (/media), so no Blob host is listed.
  "img-src 'self' blob: data: https://img.clerk.com",
  "font-src 'self' data:",
  [
    "connect-src 'self'",
    clerkFapi,
    "https://*.protect.clerk.com:*",
    // Vercel Blob client uploads (admin portrait upload).
    "https://vercel.com",
  ].join(" "),
  "worker-src 'self' blob:",
  `frame-src 'self' ${clerkProtect}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(!isDev ? ["upgrade-insecure-requests"] : []),
].join("; ");

export default clerkMiddleware(async (auth, req) => {
  if (isProtectedRoute(req)) {
    // Signed out, a router fetch (link prefetch or client navigation) would be redirected by auth.protect()
    // to Clerk's sign-in page on another origin, which a fetch can't follow (CSP connect-src, then CORS).
    // An empty plain-text answer instead: not an RSC response, so the router treats it as a prefetch miss,
    // and on a click falls back to a full page load of this URL, which auth.protect() sends to sign-in.
    // Next strips its own `rsc` header before the proxy runs, so router fetches are told apart by the
    // browser's Sec-Fetch-Dest ("empty"; page loads send "document"). Server actions (POST) and browsers
    // without the header keep Clerk's default.
    if (req.method === "GET" && req.headers.get("sec-fetch-dest") === "empty" && !(await auth()).userId) {
      return new NextResponse("", { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
    }
    await auth.protect();
  }

  // Admin area: Clerk session must carry publicMetadata.role === "admin"
  // (exposed via the custom session token claim `metadata`).
  // Every admin page, server action and API route re-checks this on the server.
  if (isAdminPage(req) || isAdminApi(req)) {
    const { userId, sessionClaims } = await auth();
    const isAdmin = sessionClaims?.metadata?.role === "admin";
    if (!isAdmin) {
      if (isAdminApi(req)) {
        return NextResponse.json({ error: "Forbidden" }, { status: userId ? 403 : 401 });
      }
      if (!userId) {
        await auth.protect();
      }
      return NextResponse.redirect(new URL("/", req.url));
    }
  }

  const response = NextResponse.next();
  response.headers.set("Content-Security-Policy", csp);
  return response;
});

export const config = {
  matcher: [
    // Skip Next internals, the PostHog proxy and static files.
    "/((?!_next|ingest|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
