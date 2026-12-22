import { getReaderText } from "@/lib/content";
import { ogCard, OG_SIZE } from "@/lib/og-card";

export const alt = "A book to read on Nousophia";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ slug: string; text: string }> }) {
  const { slug, text } = await params;
  const book = await getReaderText(slug, text);
  if (!book) return ogCard({ eyebrow: "The Library", title: "Nousophia" });
  return ogCard({
    eyebrow: `The Library · ${book.author}`,
    title: book.title,
    subtitle: book.translator ? `Read it here, translated by ${book.translator}.` : "Read it here, free.",
  });
}
