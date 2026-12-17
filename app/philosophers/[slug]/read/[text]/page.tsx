import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { getReaderText, getTextParams } from "@/lib/content";
import { readingTime } from "@/lib/reading-time";
import BookCover from "@/components/library/BookCover";
import BookContents from "@/components/reader/BookContents";
import ContinueReading from "@/components/reader/ContinueReading";
import "@/components/profile/thinker-page.css";
import "@/components/reader/reader.css";

/* A book in the reader: its cover and facts beside its title, synopsis, the way in, and its contents. */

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

const yearLabel = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;

export default async function BookPage({ params }: Props) {
  const { slug, text } = await params;
  const book = await getReaderText(slug, text);
  if (!book) notFound();

  const base = `/philosophers/${slug}/read/${text}`;

  return (
    <div className="tp rd page-container">
      <div className="tp-top">
        <nav className="tp-crumbs" aria-label="Breadcrumb">
          <ol>
            <li><Link href="/library">Library</Link></li>
            <li aria-current="page">{book.title}</li>
          </ol>
        </nav>
      </div>

      <div className="rd-bk">
        <aside className="rd-bk-side">
          <BookCover title={book.title} thinker={book.thinker} sizes="(min-width: 900px) 300px, 170px" lift={false} className="rd-bk-cover" />
          <dl className="rd-facts">
            {book.year !== 0 && (
              <div><dt>Written</dt><dd>{yearLabel(book.year)}</dd></div>
            )}
            {book.translator && (
              <div><dt>Translated by</dt><dd>{book.translator}</dd></div>
            )}
            <div><dt>Chapters</dt><dd>{book.chapters.length}</dd></div>
            <div><dt>Reading time</dt><dd>about {readingTime(book.wordCount)}</dd></div>
          </dl>
        </aside>

        <div className="rd-bk-main">
          {book.thinker.era && <span className="eyebrow">{book.thinker.era}</span>}
          <h1>{book.title}</h1>
          <p className="rd-by">
            <Link href={`/philosophers/${slug}`}>{book.thinker.name}</Link>
          </p>
          {book.synopsis && <p className="rd-syn">{book.synopsis}</p>}
          <ContinueReading
            thinker={slug}
            text={text}
            startHref={`${base}/${book.startPosition}`}
            chapterWords={book.chapters.map((c) => c.wordCount)}
            startPosition={book.startPosition}
          />

          <section className="rd-contents" aria-labelledby="h-contents">
            <h2 id="h-contents">
              <span>Contents</span>
              <span>
                {book.chapters.length} {book.chapters.length === 1 ? "chapter" : "chapters"}
              </span>
            </h2>
            <BookContents thinker={slug} text={text} chapters={book.chapters} startPosition={book.startPosition} />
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
      </div>
    </div>
  );
}
