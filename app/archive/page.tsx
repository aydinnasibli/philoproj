import type { Metadata } from "next";
import { getPhilosophersAlpha } from "@/lib/content";
import DirectoryList from "@/components/archive/DirectoryList";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://thelivingmanuscript.com";
const DESCRIPTION =
  "A complete alphabetical directory of philosophical thinkers — from Thales and Confucius to Wittgenstein.";

export const metadata: Metadata = {
  title: "Archive",
  description: DESCRIPTION,
  alternates: { canonical: "/philosophers" },
  openGraph: {
    title: "Archive",
    description: DESCRIPTION,
    type: "website",
    url: `${BASE}/philosophers`,
  },
  twitter: {
    card: "summary_large_image",
    title: "Archive",
    description: DESCRIPTION,
  },
};

export default async function ArchivePage() {
  const philosophers = await getPhilosophersAlpha();
  return <DirectoryList philosophers={philosophers} />;
}
