import type { NextConfig } from "next";

// PostHog is reached through our own domain (/ingest) so ad blockers don't drop events.
// The region follows NEXT_PUBLIC_POSTHOG_HOST (https://us.i.posthog.com or https://eu.i.posthog.com).
const posthogHost = (process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://us.i.posthog.com").replace(/\/$/, "");
const posthogAssetsHost = posthogHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  cacheComponents: true,
  // Today's prefetch behaviour (Next 16.5 asks for an explicit value); `true` becomes the default in Next 17.
  partialPrefetching: false,
  poweredByHeader: false,
  // Required by the PostHog proxy: its API paths end with a slash.
  skipTrailingSlashRedirect: true,
  images: {
    formats: ["image/avif", "image/webp"],
    imageSizes: [16, 20, 28, 32, 40, 48, 56, 64, 96, 128, 256, 384],
    remotePatterns: [
      { protocol: "https", hostname: "img.clerk.com" },
    ],
  },
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: `${posthogAssetsHost}/static/:path*` },
      { source: "/ingest/array/:path*", destination: `${posthogAssetsHost}/array/:path*` },
      { source: "/ingest/:path*", destination: `${posthogHost}/:path*` },
    ];
  },
  async headers() {
    const isDev = process.env.NODE_ENV === "development";
    const securityHeaders = [
      { key: "X-Content-Type-Options",   value: "nosniff" },
      { key: "X-Frame-Options",          value: "DENY" },
      { key: "Referrer-Policy",          value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy",       value: "camera=(), microphone=(), geolocation=()" },
      { key: "X-DNS-Prefetch-Control",   value: "on" },
      ...(!isDev ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }] : []),
    ];

    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
