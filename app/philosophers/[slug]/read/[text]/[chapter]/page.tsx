import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ArrowRight, List } from "lucide-react";
import { getChapterParams, getReaderChapter, getReaderText } from "@/lib/content";
import { readingTime } from "@/lib/reading-time";
import ChapterText from "@/components/reader/ChapterText";
import ReadingProgress from "@/components/reader/ReadingProgress";
import "@/components/profile/thinker-page.css";
import "@/components/reader/reader.css";

/* One chapter of a book in the reader: the text at a reading measure, then the way on. */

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
  const position = toPosition(chapter);
  const [book, ch] = await Promise.all([getReaderText(slug, text), getReaderChapter(slug, text, position)]);
  if (!book || !ch) notFound();

  const base = `/philosophers/${slug}/read/${text}`;
  const prev = book.chapters.find((c) => c.position === position - 1);
  const next = book.chapters.find((c) => c.position === position + 1);

  return (
    <div className="tp rd page-container">
      <ReadingProgress thinker={slug} text={text} position={ch.position} title={ch.title} />

      <div className="tp-top">
        <nav className="tp-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><Link href={`/philosophers/${slug}`}>{book.thinker.name}</Link></li>
            <li><Link href={base}>{book.title}</Link></li>
            <li aria-current="page">{ch.title}</li>
          </ol>
        </nav>
      </div>

      <article className="rd-chapter" aria-labelledby="h-chapter">
        <header>
          <span className="eyebrow">
            {[ch.part, `${ch.position} of ${book.chapters.length}`].filter(Boolean).join(" · ")}
          </span>
          <h1 id="h-chapter">{ch.title}</h1>
          <p className="rd-meta">
            <span>{book.title}</span>
            {book.translator && <span>Translated by {book.translator}</span>}
            <span>{readingTime(ch.wordCount)}</span>
          </p>
        </header>

        <ChapterText body={ch.body} />
      </article>

      <nav className="rd-next" aria-label="Chapters">
        {prev ? (
          <Link className="rd-step prev" href={`${base}/${prev.position}`}>
            <small><ArrowLeft size={14} strokeWidth={1.6} aria-hidden="true" /> Previous</small>
            <span>{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link className="rd-step next" href={`${base}/${next.position}`}>
            <small>Next <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" /></small>
            <span>{next.title}</span>
          </Link>
        ) : (
          <Link className="rd-step next" href={`/philosophers/${slug}`}>
            <small>The end <ArrowRight size={14} strokeWidth={1.6} aria-hidden="true" /></small>
            <span>Back to {book.thinker.name}</span>
          </Link>
        )}
      </nav>
      <p className="rd-back">
        <Link href={base}>
          <List size={15} strokeWidth={1.6} aria-hidden="true" />
          Contents of {book.title}
        </Link>
      </p>
    </div>
  );
}
