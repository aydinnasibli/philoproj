import type { Metadata } from "next";
import { collectionPage, social } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import { getEras, getLineageNodes, getSchoolsWithPhilosophers } from "@/lib/content";
import LineageCanvasErrorBoundary from "@/components/lineage/LineageCanvasErrorBoundary";
import { MAIN_TRADITION } from "@/lib/types";

const TITLE = "Lineage";
const DESCRIPTION =
  "Trace the living lineage of philosophical thought — from the Socratic method and Confucianism through Rationalism, Empiricism, and Existentialism to Analytic Philosophy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/lineage" },
  ...social(TITLE, DESCRIPTION, "/lineage"),
};

export default async function LineagePage() {
  const [schools, eras, nodes] = await Promise.all([getSchoolsWithPhilosophers(), getEras(), getLineageNodes()]);
  // The ruler's era bands follow one another, so only one tradition's eras can label it.
  const jsonLd = collectionPage("/lineage", TITLE, DESCRIPTION, schools.map((s) => [s.title, `/schools/${s.slug}`]));
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <LineageCanvasErrorBoundary schools={schools} nodes={nodes} eras={eras.filter((e) => e.tradition === MAIN_TRADITION)} />
    </>
  );
}
