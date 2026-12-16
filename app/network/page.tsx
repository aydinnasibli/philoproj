import type { Metadata } from "next";
import { getLineageNodes, getSchoolsWithPhilosophers } from "@/lib/content";
import SpiralNetwork from "@/components/network/SpiralNetwork";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const TITLE = "Network";
const DESCRIPTION =
  "Every thinker on one spiral, from the newest at the rim back to Thales at its heart. Travel back through time and see who shaped whom.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/network" },
  openGraph: { title: TITLE, description: DESCRIPTION, type: "website", url: `${BASE}/network` },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function NetworkPage() {
  const [nodes, schools] = await Promise.all([getLineageNodes(), getSchoolsWithPhilosophers()]);
  return <SpiralNetwork nodes={nodes} schools={schools} />;
}
