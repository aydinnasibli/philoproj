import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/lib/content";
import { SITE_URL as BASE } from "@/lib/site";
import { absUrl } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { philosophers, schools, paths, texts, questions } = await getSitemapEntries();

  // An index page changes when anything it lists does (Google uses lastModified, not priority).
  const latest = (entries: { updatedAt: Date }[]) =>
    entries.length ? new Date(Math.max(...entries.map((e) => e.updatedAt.getTime()))) : undefined;
  const all = [...philosophers, ...schools, ...paths, ...texts, ...questions];

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: BASE,                   lastModified: latest(all),          changeFrequency: "weekly",  priority: 1   },
    { url: `${BASE}/philosophers`, lastModified: latest(philosophers), changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/schools`,      lastModified: latest(schools),      changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/questions`,    lastModified: latest(questions),    changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/network`,      lastModified: latest(philosophers), changeFrequency: "weekly",  priority: 0.9 },
    { url: `${BASE}/lineage`,      lastModified: latest(all),          changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/library`,      lastModified: latest(texts),        changeFrequency: "weekly",  priority: 0.8 },
    { url: `${BASE}/paths`,        lastModified: latest(paths),        changeFrequency: "weekly",  priority: 0.7 },
    { url: `${BASE}/about`,                                            changeFrequency: "monthly", priority: 0.4 },
    { url: `${BASE}/contact`,                                          changeFrequency: "yearly",  priority: 0.3 },
    { url: `${BASE}/privacy`,                                          changeFrequency: "yearly",  priority: 0.2 },
    { url: `${BASE}/terms`,                                            changeFrequency: "yearly",  priority: 0.2 },
  ];

  return [
    ...staticRoutes,
    ...philosophers.map((p) => ({
      url: `${BASE}/philosophers/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
      // Portraits in the image sitemap, so they can be found in Google Images.
      ...(p.image && { images: [absUrl(p.image)] }),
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
    ...questions.map((q) => ({
      url: `${BASE}/questions/${q.slug}`,
      lastModified: q.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...paths.map((p) => ({
      url: `${BASE}/paths/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
