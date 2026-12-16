import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { getReaderText, getTextParams } from "@/lib/content";
import { readingTime } from "@/lib/reading-time";
import type { ReaderChapterRef } from "@/lib/types";
import ContinueReading from "@/components/reader/ContinueReading";
import "@/components/profile/thinker-page.css";
import "@/components/reader/reader.css";

/* A book in the reader: its title, translator and source, and its contents. */

type Props = { params: Promise<{ slug: string; text: string }> };

export async function generateStaticParams() {
  return getTextParams();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, text } = await params;
  const book = await getReaderText(slug, text);
  if (!book) return { title: "Not Found" };
  const title = `${book.title} by ${book.thinker.name}`;
  const description = `Read ${book.title} by ${book.thinker.name} in full${book.translator ? `, in ${book.translator}’s translation` : ""}. A public-domain text, free to read.`;
  return {
    title,
    description,
    alternates: { canonical: `/philosophers/${slug}/read/${text}` },
    openGraph: { title, description, type: "book" },
  };
}

/** Chapters in reading order, grouped by the part they sit in (consecutive runs of the same part). */
function groups(chapters: ReaderChapterRef[]): { part: string; chapters: ReaderChapterRef[] }[] {
  const out: { part: string; chapters: ReaderChapterRef[] }[] = [];
  for (const c of chapters) {
    const last = out[out.length - 1];
    if (last && last.part === c.part) last.chapters.push(c);
    else out.push({ part: c.part, chapters: [c] });
  }
  return out;
}

export default async function BookPage({ params }: Props) {
  const { slug, text } = await params;
  const book = await getReaderText(slug, text);
  if (!book) notFound();

  const base = `/philosophers/${slug}/read/${text}`;
  // A translator's introduction comes first in reading order, but the contents lead with the author's text.
  const front = book.chapters.filter((c) => c.position < book.startPosition);
  const own = book.chapters.filter((c) => c.position >= book.startPosition);
  const frontWords = front.reduce((n, c) => n + c.wordCount, 0);
  const row = (c: ReaderChapterRef) => (
    <li key={c.position}>
      <Link href={`${base}/${c.position}`}>
        <span className="t">{c.title}</span>
        <span className="m">{readingTime(c.wordCount)}</span>
      </Link>
    </li>
  );

  return (
    <div className="tp rd page-container">
      <div className="tp-top">
        <nav className="tp-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><Link href="/philosophers">Thinkers</Link></li>
            <li><Link href={`/philosophers/${slug}`}>{book.thinker.name}</Link></li>
            <li aria-current="page">{book.title}</li>
          </ol>
        </nav>
      </div>

      <header className="rd-book">
        <span className="eyebrow">
          {book.thinker.name}
          {book.year ? ` · ${book.year < 0 ? `${-book.year} BC` : book.year}` : ""}
        </span>
        <h1>{book.title}</h1>
        <p className="rd-meta">
          {book.translator && <span>Translated by {book.translator}</span>}
          <span>{book.chapters.length} {book.chapters.length === 1 ? "chapter" : "chapters"}</span>
          <span>About {readingTime(book.wordCount)} of reading</span>
        </p>
        <div className="rd-acts">
          <ContinueReading thinker={slug} text={text} startHref={`${base}/${book.startPosition}`} chapterCount={book.chapters.length} />
        </div>
      </header>

      <section className="rd-contents" aria-labelledby="h-contents">
        <h2 id="h-contents" className="eyebrow">Contents</h2>
        {groups(own).map((g, gi) => (
          <div key={gi} className="rd-group">
            {g.part && <h3>{g.part}</h3>}
            <ol>{g.chapters.map(row)}</ol>
          </div>
        ))}
        {front.length > 0 && (
          <details className="rd-group rd-front">
            <summary>
              <span className="t">
                Translator’s or editor’s introduction
                <small>
                  {front.length} {front.length === 1 ? "chapter" : "chapters"} · about {readingTime(frontWords)} · comes before the text
                </small>
              </span>
            </summary>
            <ol>{front.map(row)}</ol>
          </details>
        )}
      </section>

      <p className="rd-credit">
        Public-domain text from{" "}
        {book.sourceUrl ? (
          <a href={book.sourceUrl} target="_blank" rel="noopener noreferrer">
            {book.sourceName || "its source"}
            <ExternalLink size={13} strokeWidth={1.6} aria-hidden="true" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        ) : (
          book.sourceName
        )}
        , with its header and licence removed and its chapters set for reading here.
      </p>
    </div>
  );
}
