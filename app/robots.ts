import type { MetadataRoute } from "next";
import { SITE_URL as BASE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // `_rsc` addresses are Next.js preloads of pages crawlers already get as HTML.
      disallow: ["/admin", "/api", "/my-notes", "/dialogue", "/*?_rsc=", "/*&_rsc="],
    },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
