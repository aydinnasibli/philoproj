import { getLearningPathBySlug } from "@/lib/content";
import { ogCard, OG_SIZE } from "@/lib/og-card";

export const alt = "A learning path through philosophy on Nousophia";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const path = await getLearningPathBySlug(slug);
  if (!path) return ogCard({ eyebrow: "Learning path", title: "Nousophia" });
  return ogCard({
    eyebrow: `Learning path · ${path.steps.length} stations · ${path.estimatedMinutes} min`,
    title: path.title,
    subtitle: path.description,
  });
}
