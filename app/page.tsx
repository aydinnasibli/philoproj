import type { Metadata } from "next";
import {
  getEras,
  getLearningPathBySlug,
  getLearningPaths,
  getLibrary,
  getLineageNodes,
  getSchoolsWithPhilosophers,
} from "@/lib/content";
import MosaicHome from "@/components/home/MosaicHome";
import TodayThinker from "@/components/home/TodayThinker";
import EraSkyline, { type SkylineEra } from "@/components/home/EraSkyline";
import PathList, { type HomePath } from "@/components/home/PathList";
import Bookshelf from "@/components/home/Bookshelf";
import SchoolIndex from "@/components/home/SchoolIndex";
import AskForm from "@/components/home/AskForm";
import { HomeSection } from "@/components/home/parts";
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

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "The Living Manuscript",
  url: BASE,
  description: DESCRIPTION,
};

const face = (p: { slug: string; name: string; avatarUrl: string }) => ({ slug: p.slug, name: p.name, avatarUrl: p.avatarUrl });

async function getHomePaths(): Promise<HomePath[]> {
  const list = await getLearningPaths();
  const full = await Promise.all(list.map((p) => getLearningPathBySlug(p.slug)));
  return full.flatMap((p) => {
    if (!p) return [];
    const seen = new Set<string>();
    const faces = p.steps.flatMap((s) => {
      if (s.type !== "philosopher" || !s.philosopher || seen.has(s.philosopher.slug)) return [];
      seen.add(s.philosopher.slug);
      return [face(s.philosopher)];
    });
    return [{
      slug: p.slug,
      title: p.title,
      description: p.description,
      difficulty: p.difficulty,
      estimatedMinutes: p.estimatedMinutes,
      stepCount: p.stepCount,
      faces,
    }];
  });
}

export default async function HomePage() {
  const [nodes, eras, paths, books, schools] = await Promise.all([
    getLineageNodes(),
    getEras(),
    getHomePaths(),
    getLibrary(),
    getSchoolsWithPhilosophers(),
  ]);

  // The mosaic: every thinker with a portrait.
  const thinkers = nodes
    .filter((n) => n.avatarUrl)
    .map((n) => ({ slug: n.slug, name: n.name, avatarUrl: n.avatarUrl, hookQuote: n.hookQuote }));

  // Today's thinker: someone with a portrait and a quote to show.
  const today = nodes
    .filter((n) => n.avatarUrl && n.hookQuote.trim())
    .map((n) => ({
      slug: n.slug,
      name: n.name,
      avatarUrl: n.avatarUrl,
      hookQuote: n.hookQuote,
      shortSummary: n.shortSummary,
      birthYear: n.birthYear,
      deathYear: n.deathYear,
      eraTitle: n.eraTitle,
      coreBranch: n.coreBranch,
    }));

  // The skyline: every thinker in their era, oldest first.
  const byBirth = [...nodes].sort((a, b) => a.birthYear - b.birthYear);
  const skyline: SkylineEra[] = eras
    .map((e) => ({
      slug: e.slug,
      title: e.title,
      startYear: e.startYear,
      endYear: e.endYear,
      thinkers: byBirth.filter((n) => n.eraSlug === e.slug).map(face),
    }))
    .filter((e) => e.thinkers.length > 0);
  const first = byBirth[0];

  const schoolItems = schools.map((s) => ({
    slug: s.slug,
    title: s.title,
    eraRange: s.eraRange,
    tagline: s.tagline ?? "",
    members: s.philosophers.map(face),
  }));

  const born = nodes.map((n) => n.birthYear).filter(Boolean);
  const died = nodes.map((n) => n.deathYear).filter(Boolean);
  const stats = [
    [nodes.length, "Thinkers"],
    [schools.length, "Schools"],
    [born.length && died.length ? Math.round((Math.max(...died) - Math.min(...born)) / 100) : 0, "Centuries"],
  ] as const;

  const askable = [...nodes].sort((a, b) => a.name.localeCompare(b.name)).map(face);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(websiteJsonLd) }} />
      <MosaicHome thinkers={thinkers} stats={stats} />

      <TodayThinker thinkers={today} />

      <HomeSection
        id="eras"
        numeral="I"
        kicker="The eras"
        title="Twenty-six centuries, one conversation"
        lede={
          <>
            All {nodes.length} thinkers{first ? <>, from {first.name}</> : null} to the twentieth century, set out by the age
            they lived in. Each face opens their page.
          </>
        }
        links={[
          { href: "/network", label: "Walk the spiral" },
          { href: "/lineage", label: "See who taught whom" },
          { href: "/philosophers", label: `All ${nodes.length} thinkers` },
        ]}
      >
        <EraSkyline eras={skyline} />
      </HomeSection>

      {paths.length > 0 && (
        <HomeSection
          id="paths"
          numeral="II"
          kicker="Guided study"
          title="Start with a path"
          lede="Guided routes through a question or a tradition, a few thinkers at a time, with short readings between them."
          links={[{ href: "/paths", label: "All paths" }]}
        >
          <PathList paths={paths} />
        </HomeSection>
      )}

      {books.length > 0 && (
        <HomeSection
          id="library"
          numeral="III"
          kicker="The library"
          title="Read the books themselves"
          lede={
            <>
              {books.length} complete works, from {books[0].thinker.name} to {books.at(-1)!.thinker.name}, to read here
              chapter by chapter.
            </>
          }
        >
          <Bookshelf books={books} />
        </HomeSection>
      )}

      {schoolItems.length > 0 && (
        <HomeSection
          id="schools"
          numeral="IV"
          kicker="Schools"
          title="Schools of thought"
          lede={<>{schoolItems.length} movements, from {schoolItems[0].title.replace(/^The /, "the ")} to {schoolItems.at(-1)!.title}.</>}
          links={[{ href: "/schools", label: "All schools" }]}
        >
          <SchoolIndex schools={schoolItems} />
        </HomeSection>
      )}

      <HomeSection
        id="ask"
        numeral="V"
        kicker="Dialogue"
        title="Ask them yourself"
        lede="Choose a thinker and put a question to them. An AI answers in their voice, drawing on what they wrote."
      >
        <AskForm thinkers={askable} defaultSlug="socrates" />
      </HomeSection>
    </>
  );
}
