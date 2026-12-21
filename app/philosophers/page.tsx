import type { Metadata } from "next";
import { getEras, getThinkerIndex } from "@/lib/content";
import ThinkerGallery, { type GalleryEra } from "@/components/archive/ThinkerGallery";
import { safeJsonLd } from "@/lib/json-ld";
import { SITE_URL as BASE } from "@/lib/site";
import { breadcrumbs, graph, webPage, social } from "@/lib/seo";

const TITLE = "List of Philosophers by Era and Tradition";
const DESCRIPTION =
  "Every thinker in the world’s philosophical traditions, era by era — from Thales and Confucius to Wittgenstein.";

const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

/** Short chip label from an era title: "The Middle Ages" → "Middle Ages", "Hellenistic & Roman" → "Hellenistic". */
const shortEra = (title: string) => title.replace(/^The\s+/, "").replace(/\s+Philosophy$/, "").split(" & ")[0];

/** Era span the way the index prints it: "624 – 400 BC", "323 BC – AD 200", "1450 – 1780". */
function eraYears(start?: number, end?: number) {
  if (start == null || end == null) return "";
  if (start < 0 && end < 0) return `${-start} – ${-end} BC`;
  if (start < 0) return `${-start} BC – AD ${end}`;
  return `${start} – ${end}`;
}

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/philosophers" },
  ...social(TITLE, DESCRIPTION, "/philosophers"),
};

export default async function PhilosophersPage() {
  const [thinkers, allEras] = await Promise.all([getThinkerIndex(), getEras()]);
  const eras: GalleryEra[] = allEras.map((e, i) => ({
    slug: e.slug,
    title: e.title,
    short: shortEra(e.title),
    numeral: ROMAN[i] ?? String(i + 1),
    years: eraYears(e.startYear, e.endYear),
  }));
  const philosophers = [...thinkers].sort((a, b) => a.name.localeCompare(b.name));

  const jsonLd = graph(
    webPage("CollectionPage", "/philosophers", TITLE, DESCRIPTION, {
      mainEntity: {
        "@type": "ItemList",
        name: "Philosophers",
        numberOfItems: philosophers.length,
        itemListElement: philosophers.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${BASE}/philosophers/${p.slug}`,
          name: p.name,
        })),
      },
    }),
    breadcrumbs([["Philosophers", "/philosophers"]]),
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <ThinkerGallery thinkers={thinkers} eras={eras} />
    </>
  );
}
