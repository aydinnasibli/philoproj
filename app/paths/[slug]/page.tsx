import { getLearningPathBySlug, getLearningPathSlugs, getSchoolsWithPhilosophers } from "@/lib/content";
import { toPlate, type PlateSchool } from "@/components/schools/plates";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, breadcrumbs, citations, fitTitle, graph, metaDescription, ORG_ID, social, webPage } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import { auth } from "@clerk/nextjs/server";
import PathDetail from "@/components/paths/PathDetail";
import { getPathProgress } from "@/app/progress/actions";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const slugs = await getLearningPathSlugs();
  return slugs.length > 0 ? slugs : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const path = await getLearningPathBySlug(slug);
  if (!path) return { title: "Not Found" };

  const description = metaDescription(path.description || `Explore the "${path.title}" learning path.`);

  return {
    title: fitTitle([`${path.title}: A Guided Philosophy Reading Path`, `${path.title}: A Philosophy Reading Path`, `${path.title}: A Reading Path`, path.title]),
    description,
    alternates: { canonical: `/paths/${path.slug}` },
    ...social(path.title, description, `/paths/${path.slug}`, { type: "article", ownImage: true }),
  };
}

export default async function LearningPathPage({ params }: Props) {
  const { slug } = await params;
  const [path, all] = await Promise.all([getLearningPathBySlug(slug), getSchoolsWithPhilosophers()]);
  if (!path) notFound();

  const visited = new Set(path.steps.flatMap((s) => (s.school ? [s.school.slug] : [])));
  const schools: Record<string, PlateSchool> = Object.fromEntries(all.filter((s) => visited.has(s.slug)).map((s) => [s.slug, toPlate(s)]));

  const { userId } = await auth();
  const isAuthenticated = Boolean(userId);
  const { completedSteps } = isAuthenticated
    ? await getPathProgress(slug)
    : { completedSteps: [] };

  const pagePath = `/paths/${path.slug}`;
  const jsonLd = graph(
    webPage("WebPage", pagePath, path.title, path.description, { breadcrumb: { "@id": `${absUrl(pagePath)}#breadcrumb` } }),
    {
      "@type": "LearningResource",
      name: path.title,
      description: path.description,
      url: absUrl(pagePath),
      inLanguage: "en",
      learningResourceType: "Learning path",
      educationalLevel: path.difficulty,
      timeRequired: `PT${path.estimatedMinutes}M`,
      isAccessibleForFree: true,
      publisher: { "@id": ORG_ID },
      ...(path.sources.length > 0 && { citation: citations(path.sources) }),
      ...(path.tags.length > 0 && { keywords: path.tags.join(", ") }),
      hasPart: {
        "@type": "ItemList",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: path.steps.length,
        itemListElement: path.steps.map((s, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: s.title,
          ...(s.philosopher ? { url: absUrl(`/philosophers/${s.philosopher.slug}`) } : s.school ? { url: absUrl(`/schools/${s.school.slug}`) } : {}),
        })),
      },
    },
    { ...breadcrumbs([["Learning Paths", "/paths"], [path.title, pagePath]]), "@id": `${absUrl(pagePath)}#breadcrumb` },
  );

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
    <PathDetail path={path} schools={schools} completedSteps={completedSteps} isAuthenticated={isAuthenticated} />
    </>
  );
}
