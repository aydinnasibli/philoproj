import type { Metadata } from "next";
import { getLearningPathBySlug, getLearningPaths, getLineageNodes, getSchoolsWithPhilosophers } from "@/lib/content";
import type { LearningPathFull, MapPath } from "@/lib/types";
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

/** A path as the map draws it (/?path=<slug>, from a path page's "View on the map"). */
function toMapPath(p: LearningPathFull): MapPath {
  return {
    slug: p.slug,
    title: p.title,
    description: p.description,
    difficulty: p.difficulty,
    estimatedMinutes: p.estimatedMinutes,
    steps: p.steps.map((s) => ({
      title: s.title,
      description: s.description,
      type: s.type,
      philosopherId: s.type === "philosopher" ? s.philosopher?._id : undefined,
      schoolId: s.type === "school" ? s.school?._id : undefined,
      label:
        s.type === "philosopher" && s.philosopher ? s.philosopher.name
        : s.type === "school" && s.school ? s.school.title
        : "A short reading",
      href:
        s.type === "philosopher" && s.philosopher ? `/philosophers/${s.philosopher.slug}`
        : s.type === "school" && s.school ? `/schools/${s.school.slug}`
        : `/paths/${p.slug}`,
    })),
  };
}

async function getMapPaths(): Promise<MapPath[]> {
  const list = await getLearningPaths();
  const full = await Promise.all(list.map((p) => getLearningPathBySlug(p.slug)));
  return full.flatMap((p) => (p ? [toMapPath(p)] : []));
}

export default async function HomePage() {
  const [nodes, schools, paths] = await Promise.all([
    getLineageNodes(),
    getSchoolsWithPhilosophers(),
    getMapPaths(),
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
      <HomeClient nodes={nodes} schools={schools} paths={paths} />
    </>
  );
}
