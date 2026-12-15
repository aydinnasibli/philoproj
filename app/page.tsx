import type { Metadata } from "next";
import { getLineageNodes, getSchoolsWithPhilosophers } from "@/lib/content";
import HomeClient from "./HomeClient";
import HeroOverlayClient from "@/components/network/HeroOverlayClient";
import { safeJsonLd } from "@/lib/json-ld";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const DESCRIPTION =
  "A living map of Western philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.";

export const metadata: Metadata = {
  title: { absolute: "The Living Manuscript" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: "The Living Manuscript",
    description: DESCRIPTION,
    type: "website",
    url: BASE,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "The Living Manuscript",
    description: DESCRIPTION,
  },
};

/** "Or start with" on the title screen: five well-known ways in, oldest first. Missing slugs are skipped. */
const STARTER_SLUGS = ["socrates", "plato", "descartes", "kant", "nietzsche"];

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "The Living Manuscript",
  url: BASE,
  description: DESCRIPTION,
};

export default async function HomePage() {
  const [nodes, schools] = await Promise.all([
    getLineageNodes(),
    getSchoolsWithPhilosophers(),
  ]);

  const starters = STARTER_SLUGS.flatMap((slug) => {
    const n = nodes.find((x) => x.slug === slug);
    return n ? [{ slug: n.slug, label: n.name.split(" ").at(-1) ?? n.name, avatarUrl: n.avatarUrl }] : [];
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }}
      />
      {/* Page heading for screen readers on desktop (the phone list has its own visible h1). */}
      <h1 className="sr-only max-md:hidden">The Living Manuscript — a network of Western philosophers</h1>
      {/* In the static shell, first in the page, so it is the first thing painted. The page has no Suspense
          boundary (no app/loading.tsx): React holds back large finished boundaries and paints their fallback
          first, which showed "Loading the network…" before this. Returning visitors and /?focus= arrivals
          have it hidden before paint by HERO_SKIP_SCRIPT (app/layout.tsx), then removed on hydration. */}
      <HeroOverlayClient
        thinkerCount={nodes.length}
        eraCount={new Set(nodes.map((n) => n.eraId).filter(Boolean)).size}
        starters={starters}
      />
      <HomeClient nodes={nodes} schools={schools} />
    </>
  );
}
