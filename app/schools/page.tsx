import type { Metadata } from "next";
import { getSchoolsWithPhilosophers } from "@/lib/content";
import SchoolsIndex from "@/components/schools/SchoolsIndex";
import { toPlate } from "@/components/schools/plates";
import { MAIN_TRADITION } from "@/lib/types";
import { safeJsonLd } from "@/lib/json-ld";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const TITLE = "Schools of Thought";
const DESCRIPTION =
  "The great philosophical traditions of the world: from Stoicism, Confucianism and Buddhism to Existentialism and Analytic Philosophy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/schools" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: `${BASE}/schools`,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default async function SchoolsPage() {
  const schools = await getSchoolsWithPhilosophers();
  // The main tradition first, the others in the order their first school appears.
  const traditions = [...new Set([MAIN_TRADITION, ...schools.map((s) => s.tradition)])].filter((t) =>
    schools.some((s) => s.tradition === t),
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Philosophy Schools of Thought",
    description: DESCRIPTION,
    url: `${BASE}/schools`,
    itemListElement: schools.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: `${BASE}/schools/${s.slug}`,
      name: s.title,
    })),
  };

  return (
    <div className="min-h-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
      />
      <div className="page-container pt-[clamp(32px,6vh,72px)] pb-24">
        <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">The Living Manuscript · Schools</div>
        <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
          Schools of Thought
        </h1>
        <p className="m-0 font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300 max-w-[56ch]">
          The great traditions of the world, from the Milesians and Confucius to the Frankfurt School. Each plate is a
          school’s own thinkers; open it to read what they held and where it led.
        </p>
        <SchoolsIndex schools={schools.map(toPlate)} traditions={traditions} />
      </div>
    </div>
  );
}
