import { SITE_URL as BASE } from "@/lib/site";
import { CONTACT_EMAIL } from "@/lib/contact";

export const SITE_NAME = "Nousophia";
export const SITE_DESCRIPTION =
  "A living map of the world’s philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.";

/** Stable @id values, so every page's graph points at the same site and publisher nodes. */
export const ORG_ID = `${BASE}/#organization`;
export const WEBSITE_ID = `${BASE}/#website`;

export const absUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${BASE}${path.startsWith("/") ? "" : "/"}${path}`);

/** schema.org dates are ISO 8601 years ("0204"); BC years have no form Google reads, so they're left out. */
export const isoYear = (y: number | undefined) => (y && y > 0 ? String(y).padStart(4, "0") : undefined);

export const breadcrumbs = (items: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: [["Home", "/"] as const, ...items].map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: path === "/" ? BASE : absUrl(path),
  })),
});

/** The page's own node, tied to the site so answer engines see one publisher behind every page. */
export const webPage = (type: string, path: string, name: string, description: string, extra: Record<string, unknown> = {}) => ({
  "@type": type,
  "@id": `${absUrl(path)}#webpage`,
  url: absUrl(path),
  name,
  description,
  inLanguage: "en",
  isPartOf: { "@id": WEBSITE_ID },
  publisher: { "@id": ORG_ID },
  ...extra,
});

const SITE_NODES = [
  {
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    url: BASE,
    logo: { "@type": "ImageObject", url: `${BASE}/apple-icon`, width: 180, height: 180 },
    description: SITE_DESCRIPTION,
    email: CONTACT_EMAIL,
    contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: CONTACT_EMAIL, url: `${BASE}/contact` },
    // How entries are made and corrected: what search engines read as the site's editorial standards.
    publishingPrinciples: `${BASE}/about#editorial-policy`,
    correctionsPolicy: `${BASE}/about#corrections`,
  },
  {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: SITE_NAME,
    url: BASE,
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    publisher: { "@id": ORG_ID },
  },
];

/** A page's JSON-LD: the site and publisher, then the page's own nodes. */
export const graph = (...nodes: object[]) => ({ "@context": "https://schema.org", "@graph": [...SITE_NODES, ...nodes] });

/** The site card for pages with no share image of their own (a page's `openGraph` replaces the root one). */
const SITE_CARD = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME };

/**
 * openGraph + twitter for a page. Pass `ownImage` when the route has its own opengraph-image file,
 * which Next adds itself.
 */
export function social(
  title: string,
  description: string,
  path: string,
  opts: { type?: "website" | "article" | "profile" | "book"; ownImage?: boolean; image?: string } = {},
) {
  const images = opts.ownImage ? undefined : [opts.image ? { ...SITE_CARD, url: opts.image, alt: title } : SITE_CARD];
  return {
    openGraph: { title, description, url: absUrl(path), siteName: SITE_NAME, locale: "en_US", type: opts.type ?? "website", ...(images && { images }) },
    twitter: { card: "summary_large_image" as const, title, description, ...(images && { images }) },
  };
}

/** An index page: a CollectionPage whose main entity lists what it links to. */
export const collectionPage = (path: string, name: string, description: string, items: [name: string, path: string][], crumb = name) =>
  graph(
    webPage("CollectionPage", path, name, description, {
      breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: items.length,
        itemListElement: items.map(([itemName, itemPath], i) => ({ "@type": "ListItem", position: i + 1, name: itemName, url: absUrl(itemPath) })),
      },
    }),
    { ...breadcrumbs([[crumb, path]]), "@id": `${absUrl(path)}#breadcrumb` },
  );

/**
 * A meta description Google shows whole (~160 characters): the summary's opening sentences that fit,
 * else the summary cut at a word. Pages keep the full text for readers and answer engines.
 */
export function metaDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  let out = "";
  for (const sentence of clean.match(/[^.!?]+[.!?]+(\s|$)/g) ?? []) {
    if ((out + sentence).trim().length > max) break;
    out += sentence;
  }
  if (out.trim().length >= 100) return out.trim();
  return `${clean.slice(0, max - 1).replace(/[\s,;:—–-]+\S*$/, "")}…`;
}

/** The longest title that Google shows whole (~60 characters), trying richer forms first. */
export function fitTitle(forms: string[], max = 60): { absolute: string } {
  const withSite = forms.flatMap((f) => [`${f} | ${SITE_NAME}`, f]);
  return { absolute: withSite.find((f) => f.length <= max) ?? withSite[withSite.length - 1]! };
}

/** schema.org sameAs: the Wikidata item and Wikipedia article that name the same person or idea. */
export const sameAs = (e: { wikidataId: string; wikipediaUrl: string }) => {
  const links = [e.wikidataId && `https://www.wikidata.org/wiki/${e.wikidataId}`, e.wikipediaUrl].filter(Boolean);
  return links.length ? { sameAs: links } : {};
};

/** The works a page's claims rest on, for its structured data. */
export const citations = (sources: { citation: string; url: string }[]) =>
  sources.map((s) => ({ "@type": "CreativeWork", name: s.citation, ...(s.url && { url: s.url }) }));
