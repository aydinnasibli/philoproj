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
import TodayThinker, { type TodayLink } from "@/components/home/TodayThinker";
import EraStrata, { type EraStrataItem } from "@/components/home/EraStrata";
import PathList, { type HomePath } from "@/components/home/PathList";
import Bookshelf from "@/components/home/Bookshelf";
import SchoolIndex from "@/components/home/SchoolIndex";
import AskForm from "@/components/home/AskForm";
import { HomeSection } from "@/components/home/parts";
import { safeJsonLd } from "@/lib/json-ld";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const DESCRIPTION =
  "A living map of the world’s philosophical thought — trace the lineage, ideas, and connections of history's greatest thinkers.";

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

  const byId = new Map(nodes.map((n) => [n._id, n]));
  const RANK = { strong: 0, medium: 1, weak: 2 } as const;
  type Raw = { id: string; strength: keyof typeof RANK; kind: TodayLink["kind"] };
  const toLinks = (raw: Raw[]): TodayLink[] => {
    const seen = new Set<string>();
    return raw
      .flatMap((l) => {
        const n = byId.get(l.id);
        return n ? [{ n, l }] : [];
      })
      .sort((a, b) => RANK[a.l.strength] - RANK[b.l.strength] || a.n.birthYear - b.n.birthYear)
      .flatMap(({ n, l }) => {
        if (seen.has(n.slug)) return [];
        seen.add(n.slug);
        return [{ slug: n.slug, name: n.name, avatarUrl: n.avatarUrl, kind: l.kind }];
      });
  };
  // Whom each thinker influenced: the reverse of everyone else's "influenced by".
  const influenced = new Map<string, Raw[]>();
  for (const n of nodes)
    for (const l of n.influences) influenced.set(l.id, [...(influenced.get(l.id) ?? []), { id: n._id, strength: l.strength, kind: "influenced" }]);

  // Today's thinker: someone with a portrait and a quote to show, with who shaped them and whom they shaped.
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
      learnedFrom: toLinks([
        ...n.mentors.map((l) => ({ ...l, kind: "taught" as const })),
        ...n.influences.map((l) => ({ ...l, kind: "influenced" as const })),
      ]),
      passedOn: toLinks([...n.students.map((l) => ({ ...l, kind: "taught" as const })), ...(influenced.get(n._id) ?? [])]),
    }));

  // The layers: every era, its thinkers oldest first, and what it was about.
  const byBirth = [...nodes].sort((a, b) => a.birthYear - b.birthYear);
  const strata: EraStrataItem[] = eras.flatMap((e) => {
    if (e.startYear === undefined || e.endYear === undefined) return [];
    const members = byBirth.filter((n) => n.eraSlug === e.slug);
    return [{
      slug: e.slug,
      title: e.title,
      short: e.title.replace(/^The\s+/, "").replace(/\s+Philosophy$/, "").replace(/\s*&\s*Roman$/, ""),
      tradition: e.tradition,
      start: e.startYear,
      end: e.endYear,
      description: members[0]?.eraDescription ?? "",
      thinkers: members.map(face),
    }];
  });
  const first = byBirth[0];

  const schoolItems = schools.map((s) => ({
    slug: s.slug,
    title: s.title,
    eraRange: s.eraRange,
    tagline: s.tagline ?? "",
    startYear: s.startYear ?? 0,
    coreIdeas: s.coreIdeas.slice(0, 3),
    ledTo: s.influencedTo.map((l) => l.slug),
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

      <HomeSection
        id="eras"
        numeral="I"
        kicker="The eras"
        title="Twenty-six centuries, in layers"
        lede={
          <>
            Each era is a sheet laid on the one before, at the height of its date, so the gaps between them are real
            time. All {nodes.length} thinkers{first ? <>, from {first.name},</> : null} stand on their era.
          </>
        }
        links={[
          { href: "/network", label: "Walk the spiral" },
          { href: "/lineage", label: "See who taught whom" },
          { href: "/philosophers", label: `All ${nodes.length} thinkers` },
        ]}
      >
        <EraStrata eras={strata} />
      </HomeSection>

      <TodayThinker thinkers={today} numeral="II" />

      {paths.length > 0 && (
        <HomeSection
          id="paths"
          numeral="III"
          kicker="Guided study"
          title="Start with a path"
          lede="Guided routes through a question or a tradition, a few thinkers at a time. Each line runs in the order you read them."
          links={[{ href: "/paths", label: "All paths" }]}
        >
          <PathList paths={paths} />
        </HomeSection>
      )}

      {books.length > 0 && (
        <HomeSection
          id="library"
          numeral="IV"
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
          numeral="V"
          kicker="Schools"
          title="Schools of thought"
          lede={<>{schoolItems.length} movements, set out by descent: each school sits one row below the latest school it grew out of, so a line of teaching reads straight down the page.</>}
          links={[{ href: "/schools", label: "All schools" }]}
        >
          <SchoolIndex schools={schoolItems} />
        </HomeSection>
      )}

      <HomeSection
        id="ask"
        numeral="VI"
        kicker="Dialogue"
        title="Ask them yourself"
        lede="Choose a thinker and put a question to them. An AI answers in their voice, drawing on what they wrote."
      >
        <AskForm thinkers={askable} defaultSlug="socrates" />
      </HomeSection>
    </>
  );
}
