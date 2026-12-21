import type { Metadata } from "next";
import { social } from "@/lib/seo";
import { getPhilosophersAlpha } from "@/lib/content";
import DirectoryList from "@/components/archive/DirectoryList";

const DESCRIPTION =
  "A complete alphabetical directory of philosophical thinkers — from Thales and Confucius to Wittgenstein.";

export const metadata: Metadata = {
  title: "Archive",
  description: DESCRIPTION,
  alternates: { canonical: "/philosophers" },
  ...social("Archive", DESCRIPTION, "/philosophers"),
};

export default async function ArchivePage() {
  const philosophers = await getPhilosophersAlpha();
  return <DirectoryList philosophers={philosophers} />;
}
