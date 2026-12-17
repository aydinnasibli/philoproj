import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getChapterParams, getReaderChapter, getReaderText } from "@/lib/content";
import ChapterText from "@/components/reader/ChapterText";
import ChapterReader from "@/components/reader/ChapterReader";
import "@/components/profile/thinker-page.css";
import "@/components/reader/reader.css";

/* One chapter of a book in the reader: the text in a quiet column, then the way on. */

type Props = { params: Promise<{ slug: string; text: string; chapter: string }> };

export async function generateStaticParams() {
  return getChapterParams();
}

/** "3" → 3; anything else (a "03", "3.5", "abc") is not a chapter address. */
const toPosition = (s: string) => (/^[1-9]\d{0,4}$/.test(s) ? Number(s) : NaN);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, text, chapter } = await params;
  const [book, ch] = await Promise.all([getReaderText(slug, text), getReaderChapter(slug, text, toPosition(chapter))]);
  if (!book || !ch) return { title: "Not Found" };
  const title = `${ch.title} · ${book.title}`;
  return {
    title,
    description: `${ch.title} of ${book.title} by ${book.thinker.name}${book.translator ? `, translated by ${book.translator}` : ""}. Free to read.`,
    alternates: { canonical: `/philosophers/${slug}/read/${text}/${ch.position}` },
  };
}

export default async function ChapterPage({ params }: Props) {
  const { slug, text, chapter } = await params;
  const [book, ch] = await Promise.all([getReaderText(slug, text), getReaderChapter(slug, text, toPosition(chapter))]);
  if (!book || !ch) notFound();

  return (
    <ChapterReader
      key={ch.position}
      thinker={{ slug, name: book.thinker.name, avatarUrl: book.thinker.avatarUrl }}
      book={{ slug: text, title: book.title, translator: book.translator, startPosition: book.startPosition }}
      chapters={book.chapters}
      chapter={{ position: ch.position, part: ch.part, title: ch.title, wordCount: ch.wordCount }}
    >
      <ChapterText body={ch.body} />
    </ChapterReader>
  );
}
