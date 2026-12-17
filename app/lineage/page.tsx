import type { Metadata } from "next";
import { getEras, getSchoolsWithPhilosophers } from "@/lib/content";
import LineageCanvasErrorBoundary from "@/components/lineage/LineageCanvasErrorBoundary";
import { MAIN_TRADITION } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const TITLE = "Lineage";
const DESCRIPTION =
  "Trace the living lineage of philosophical thought — from the Socratic method and Confucianism through Rationalism, Empiricism, and Existentialism to Analytic Philosophy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/lineage" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: `${BASE}/lineage`,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default async function LineagePage() {
  const [schools, eras] = await Promise.all([getSchoolsWithPhilosophers(), getEras()]);
  // The ruler's era bands follow one another, so only one tradition's eras can label it.
  return <LineageCanvasErrorBoundary schools={schools} eras={eras.filter((e) => e.tradition === MAIN_TRADITION)} />;
}
