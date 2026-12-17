import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/content";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { philosophers, schools, paths, texts } = await getSitemapEntries();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE,                   changeFrequency: "weekly",  priority: 1   },
    { url: `${BASE}/philosophers`, changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/schools`,      changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/network`,      changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/lineage`,      changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/library`,      changeFrequency: "weekly",  priority: 0.8 },
    { url: `${BASE}/paths`,        changeFrequency: "weekly",  priority: 0.7 },
  ];

  return [
    ...staticRoutes,
    ...philosophers.map((p) => ({
      url: `${BASE}/philosophers/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...texts.map((x) => ({
      url: `${BASE}/philosophers/${x.slug}`,
      lastModified: x.updatedAt,
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
    ...schools.map((s) => ({
      url: `${BASE}/schools/${s.slug}`,
      lastModified: s.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...paths.map((p) => ({
      url: `${BASE}/paths/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
