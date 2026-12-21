import type { Metadata } from "next";
import { collectionPage, social } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import { getLineageNodes, getSchoolsWithPhilosophers } from "@/lib/content";
import SpiralNetwork from "@/components/network/SpiralNetwork";

const TITLE = "Map of Philosophers: Who Influenced Whom";
const DESCRIPTION =
  "Every thinker on one spiral, from the newest at the rim back to Thales at its heart. Travel back through time and see who shaped whom.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/network" },
  ...social(TITLE, DESCRIPTION, "/network"),
};

export default async function NetworkPage() {
  const [nodes, schools] = await Promise.all([getLineageNodes(), getSchoolsWithPhilosophers()]);
  const jsonLd = collectionPage("/network", TITLE, DESCRIPTION, nodes.map((n) => [n.name, `/philosophers/${n.slug}`]), "Network");
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <SpiralNetwork nodes={nodes} schools={schools} />
    </>
  );
}
