import { getSchoolBySlug } from "@/lib/content";
import { ogCard, OG_SIZE } from "@/lib/og-card";
import { introText } from "@/lib/long-text";

export const alt = "A school of philosophy on Nousophia";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const school = await getSchoolBySlug(slug);
  if (!school) return ogCard({ eyebrow: "School of thought", title: "Nousophia" });
  return ogCard({
    eyebrow: [school.tradition, school.eraRange].filter(Boolean).join(" · ") || "School of thought",
    title: school.title,
    subtitle: school.tagline || introText(school.description),
  });
}
