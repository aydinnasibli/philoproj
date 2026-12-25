import { getQuestionBySlug } from "@/lib/content";
import { ogCard, OG_SIZE } from "@/lib/og-card";

export const alt = "A question of philosophy on Nousophia";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const q = await getQuestionBySlug(slug);
  if (!q) return ogCard({ eyebrow: "Question", title: "Nousophia" });
  return ogCard({ eyebrow: q.topic, title: q.title, subtitle: q.sides.map((s) => `${s.person.name}: ${s.answer}`).join("  ") });
}
