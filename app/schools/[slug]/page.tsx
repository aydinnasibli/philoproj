import { getSchoolBySlug, getSchoolSlugs, getSchoolsWithPhilosophers } from "@/lib/content";
import { safeJsonLd } from "@/lib/json-ld";
import SchoolDetail from "@/components/schools/SchoolDetail";
import { toPlate, toRoman } from "@/components/schools/plates";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return getSchoolSlugs();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);
  if (!school) return { title: "Not Found" };

  const description = school.description || `Explore the ${school.title} school of philosophy.`;
  const url = `${BASE}/schools/${school.slug}`;

  return {
    title: school.title,
    description,
    alternates: { canonical: `/schools/${school.slug}` },
    openGraph: {
      title: school.title,
      description,
      type: "website",
      url,
    },
    twitter: {
      card: "summary_large_image",
      title: school.title,
      description,
    },
  };
}

export default async function SchoolPage({ params }: Props) {
  const { slug } = await params;
  const [school, all] = await Promise.all([getSchoolBySlug(slug), getSchoolsWithPhilosophers()]);
  if (!school) notFound();

  // Plate numbers follow the Schools index: every school in order of founding.
  const numerals = Object.fromEntries(all.map((s, i) => [s.slug, toRoman(i + 1)]));
  const bySlug = new Map(all.map((s) => [s.slug, s]));
  const plates = (refs: { slug: string }[]) => refs.flatMap((r) => { const s = bySlug.get(r.slug); return s ? [toPlate(s)] : []; });
  const at = all.findIndex((s) => s.slug === school.slug);
  const neighbour = (i: number) => (all[i] ? { slug: all[i].slug, title: all[i].title, numeral: toRoman(i + 1) } : undefined);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        name: school.title,
        description: school.description || undefined,
        url: `${BASE}/schools/${school.slug}`,
        ...(school.eraRange && { temporalCoverage: school.eraRange }),
        ...(school.philosophers.length > 0 && {
          member: school.philosophers.map((p) => ({
            "@type": "Person",
            name: p.name,
            url: `${BASE}/philosophers/${p.slug}`,
          })),
        }),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home",    item: BASE },
          { "@type": "ListItem", position: 2, name: "Schools", item: `${BASE}/schools` },
          { "@type": "ListItem", position: 3, name: school.title, item: `${BASE}/schools/${school.slug}` },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <SchoolDetail
        school={school}
        numeral={numerals[school.slug] ?? ""}
        parents={plates(school.influencedBy)}
        heirs={plates(school.influencedTo)}
        numerals={numerals}
        prev={at > 0 ? neighbour(at - 1) : undefined}
        next={at >= 0 ? neighbour(at + 1) : undefined}
      />
    </>
  );
}
