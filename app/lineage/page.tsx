import type { Metadata } from "next";
import { getEras, getSchoolsWithPhilosophers } from "@/lib/content";
import LineageCanvasErrorBoundary from "@/components/lineage/LineageCanvasErrorBoundary";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const TITLE = "Lineage";
const DESCRIPTION =
  "Trace the living lineage of Western philosophical thought — from the Socratic method through Rationalism, Empiricism, and Existentialism to Analytic Philosophy.";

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
  return <LineageCanvasErrorBoundary schools={schools} eras={eras} />;
}
