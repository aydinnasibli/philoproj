import { getLibrary, getSchoolBySlug, getSchoolSlugs, getSchoolsWithPhilosophers, getThinkerIndex } from "@/lib/content";
import { safeJsonLd } from "@/lib/json-ld";
import SchoolDetail from "@/components/schools/SchoolDetail";
import { toPlate } from "@/components/schools/plates";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, breadcrumbs, citations, fitTitle, graph, metaDescription, ORG_ID, sameAs, social, webPage } from "@/lib/seo";
import { introText } from "@/lib/long-text";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getSchoolSlugs();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);
  if (!school) return { title: "Not Found" };

  const description = metaDescription(introText(school.description) || `Explore the ${school.title} school of philosophy.`);

  return {
    title: fitTitle([`${school.title}: Core Ideas and Key Thinkers`, `${school.title}: Core Ideas`, school.title]),
    description,
    alternates: { canonical: `/schools/${school.slug}` },
    ...social(school.title, description, `/schools/${school.slug}`, { type: "article", ownImage: true }),
  };
}

export default async function SchoolPage({ params }: Props) {
  const { slug } = await params;
  const [school, all, thinkers, library] = await Promise.all([getSchoolBySlug(slug), getSchoolsWithPhilosophers(), getThinkerIndex(), getLibrary()]);
  if (!school) notFound();

  const bySlug = new Map(all.map((s) => [s.slug, s]));
  const plates = (refs: { slug: string }[]) => refs.flatMap((r) => { const s = bySlug.get(r.slug); return s ? [toPlate(s)] : []; });
  const at = all.findIndex((s) => s.slug === school.slug);
  const neighbour = (i: number) => (all[i] ? { slug: all[i].slug, title: all[i].title } : undefined);

  const memberSlugs = new Set(school.philosophers.map((p) => p.slug));
  const books = library.filter((b) => memberSlugs.has(b.thinker.slug));

  const path = `/schools/${school.slug}`;
  const summary = introText(school.description);
  const thinkerRef = (p: { name: string; slug: string }) => ({ "@type": "Person", name: p.name, url: absUrl(`/philosophers/${p.slug}`) });
  const jsonLd = graph(
    webPage("WebPage", path, school.title, summary, {
      breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
      mainEntity: { "@id": `${absUrl(path)}#article` },
    }),
    {
      // A school of thought is a body of ideas, not an organization: the page is an article about it.
      "@type": "Article",
      "@id": `${absUrl(path)}#article`,
      headline: school.title,
      description: summary || undefined,
      url: absUrl(path),
      inLanguage: "en",
      author: { "@id": ORG_ID },
      publisher: { "@id": ORG_ID },
      image: `${absUrl(path)}/opengraph-image`,
      about: { "@type": "Thing", name: school.title, ...(school.tagline && { description: school.tagline }), ...sameAs(school) },
      ...(school.eraRange && { temporalCoverage: school.eraRange }),
      ...(school.sources.length > 0 && { citation: citations(school.sources) }),
      ...(school.coreIdeas.length > 0 && { keywords: school.coreIdeas.join(", ") }),
      ...(school.philosophers.length > 0 && { mentions: school.philosophers.map(thinkerRef) }),
    },
    { ...breadcrumbs([["Schools", "/schools"], [school.title, path]]), "@id": `${absUrl(path)}#breadcrumb` },
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <SchoolDetail
        school={school}
        thinkers={thinkers}
        books={books}
        parents={plates(school.influencedBy)}
        heirs={plates(school.influencedTo)}
        prev={at > 0 ? neighbour(at - 1) : undefined}
        next={at >= 0 ? neighbour(at + 1) : undefined}
      />
    </>
  );
}
