import type { Metadata } from "next";
import {
  getEras,
  getLearningPathBySlug,
  getLearningPaths,
  getLibrary,
  getLineageNodes,
  getQuestions,
  getSchoolsWithPhilosophers,
} from "@/lib/content";
import MosaicHome from "@/components/home/MosaicHome";
import TodayThinker, { type TodayLink } from "@/components/home/TodayThinker";
import EraStrata, { type EraStrataItem } from "@/components/home/EraStrata";
import PathList, { type HomePath } from "@/components/home/PathList";
import Bookshelf, { firstBooks } from "@/components/home/Bookshelf";
import SchoolPlates from "@/components/home/SchoolPlates";
import ContinueRow from "@/components/home/ContinueRow";
import ForYou from "@/components/home/ForYou";
import { pathOutline } from "@/lib/paths";
import { suggestAfter } from "@/lib/suggest";
import type { LearningPathFull } from "@/lib/types";
import WhereNext from "@/components/home/WhereNext";
import { HomeSection } from "@/components/home/parts";
import QuestionCard from "@/components/questions/QuestionCard";
import "@/components/questions/questions.css";
import { buildThread } from "@/lib/thread";
import { safeJsonLd } from "@/lib/json-ld";
import { graph, ORG_ID, SITE_DESCRIPTION, SITE_NAME, webPage, social } from "@/lib/seo";

const DESCRIPTION = SITE_DESCRIPTION;
const HOME_TITLE = `${SITE_NAME}: An Interactive Map of World Philosophy`;

export const metadata: Metadata = {
  // The brand alone says nothing to a searcher; the title also names what the site is.
  title: { absolute: HOME_TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  ...social(HOME_TITLE, DESCRIPTION, "/"),
};

const homeJsonLd = graph(webPage("WebPage", "/", SITE_NAME, DESCRIPTION, { about: { "@id": ORG_ID } }));

const face = (p: { slug: string; name: string; avatarUrl: string }) => ({ slug: p.slug, name: p.name, avatarUrl: p.avatarUrl });

async function getFullPaths(): Promise<LearningPathFull[]> {
  const list = await getLearningPaths();
  return (await Promise.all(list.map((p) => getLearningPathBySlug(p.slug)))).filter((p) => p !== null);
}

function toHomePath(p: LearningPathFull): HomePath {
  const seen = new Set<string>();
  const faces = p.steps.flatMap((s) => {
    if (s.type !== "philosopher" || !s.philosopher || seen.has(s.philosopher.slug)) return [];
    seen.add(s.philosopher.slug);
    return [face(s.philosopher)];
  });
  return {
    slug: p.slug,
    title: p.title,
    description: p.description,
    difficulty: p.difficulty,
    estimatedMinutes: p.estimatedMinutes,
    stepCount: p.stepCount,
    faces,
  };
}

export default async function HomePage() {
  const [nodes, eras, paths, books, schools, questions] = await Promise.all([
    getLineageNodes(),
    getEras(),
    getFullPaths(),
    getLibrary(),
    getSchoolsWithPhilosophers(),
    getQuestions(),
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
      circa: n.circa,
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
      tradition: e.tradition,
      start: e.startYear,
      end: e.endYear,
      description: members[0]?.eraDescription ?? "",
      thinkers: members.map(face),
    }];
  });
  const first = byBirth[0];


  const thread = buildThread(nodes);

  // What to read after each author on the shelf; the browser knows which of them the reader has read.
  const after = Object.fromEntries([...new Set(books.map((b) => b.thinker.slug))].map((slug) => [slug, suggestAfter(nodes, books, slug)]));

  const born = nodes.map((n) => n.birthYear).filter(Boolean);
  const died = nodes.map((n) => n.deathYear).filter(Boolean);
  const stats = [
    [nodes.length, "Thinkers"],
    [schools.length, "Schools"],
    [born.length && died.length ? Math.round((Math.max(...died) - Math.min(...born)) / 100) : 0, "Centuries"],
  ] as const;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(homeJsonLd) }} />
      <MosaicHome thinkers={thinkers} stats={stats} />
      <ContinueRow books={books} faces={nodes.map((n) => ({ slug: n.slug, avatarUrl: n.avatarUrl }))} paths={paths.map(pathOutline)} />

      <ForYou books={books} after={after} />

      <TodayThinker thinkers={today} numeral="I" />

      <HomeSection
        id="eras"
        numeral="II"
        kicker="The eras"
        title="Twenty-six centuries, in layers"
        lede={
          <>
            Each era is a volume as thick as it lasted, laid on the pile in the order it began, with its thinkers
            printed on its cover. Scroll to stack all {nodes.length} of them{first ? <>, from {first.name}</> : null} to
            our own century.
          </>
        }
        links={[
          { href: "/network", label: "Walk the spiral" },
          { href: "#next-title", label: "Follow a thread" },
          { href: "/lineage", label: "See who taught whom" },
          { href: "/philosophers", label: `All ${nodes.length} thinkers` },
        ]}
      >
        <EraStrata eras={strata} />
      </HomeSection>

      {questions.length > 0 && (
        <HomeSection
          id="questions"
          numeral="III"
          kicker="Questions"
          title="Begin with a question"
          lede="Each one is a debate. Two thinkers who disagree face each other, and you decide."
          links={[{ href: "/questions", label: `All ${questions.length} questions` }]}
        >
          <ul className="qp q-grid">
            {questions.slice(0, 3).map((q) => (
              <li key={q.slug}>
                <QuestionCard question={q} as="h3" />
              </li>
            ))}
          </ul>
        </HomeSection>
      )}

      {paths.length > 0 && (
        <HomeSection
          id="paths"
          numeral="IV"
          kicker="Guided study"
          title="Start with a path"
          lede="Guided routes through a question or a tradition, a few thinkers at a time. Each line runs in the order you read them."
          links={[{ href: "/paths", label: "All paths" }]}
        >
          <PathList paths={paths.map(toHomePath)} />
        </HomeSection>
      )}

      {books.length > 0 && (
        <HomeSection
          id="library"
          numeral="V"
          kicker="The library"
          title="Read the books themselves"
          links={[{ href: "/library", label: `All ${books.length} books` }]}
          lede={
            <>
              {books.length} books, from {books[0].thinker.name} to {books.at(-1)!.thinker.name}, to read here chapter by
              chapter. Here are a few to begin with.
            </>
          }
        >
          <Bookshelf books={firstBooks(books)} />
        </HomeSection>
      )}

      {schools.length > 0 && (
        <HomeSection
          id="schools"
          numeral="VI"
          kicker="Schools"
          title="Schools of thought"
          lede={
            <>
              {schools.length} movements from every tradition, each drawn as a plate of its own thinkers. Here are the
              largest; open one to read what its thinkers held and where it led.
            </>
          }
          links={[
            { href: "/schools", label: `All ${schools.length} schools` },
            { href: "/lineage", label: "The whole family tree" },
          ]}
        >
          <SchoolPlates schools={schools} />
        </HomeSection>
      )}

      {thread.opening.length > 0 && <WhereNext {...thread} />}
    </>
  );
}
