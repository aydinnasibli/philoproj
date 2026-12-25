import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { absUrl, breadcrumbs, fitTitle, graph, isoYear, metaDescription, social, webPage } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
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
  const title = `${book.title} by ${book.author}`;
  const description = metaDescription(
    `Read ${book.title} by ${book.author} free${book.translator ? `, in ${book.translator}’s translation` : ""}.${book.synopsis ? ` ${book.synopsis}` : ""}`,
  );
  return {
    title: fitTitle([`${title}: Read Free Online`, title, book.title]),
    description,
    alternates: { canonical: `/philosophers/${slug}/read/${text}` },
    ...social(title, description, `/philosophers/${slug}/read/${text}`, { type: "book", ownImage: true }),
  };
}

const yearLabel = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;

export default async function BookPage({ params }: Props) {
  const { slug, text } = await params;
  const book = await getReaderText(slug, text);
  if (!book) notFound();

  const base = `/philosophers/${slug}/read/${text}`;
  const jsonLd = graph(
    webPage("WebPage", base, book.title, book.synopsis || `${book.title} by ${book.author}`, {
      breadcrumb: { "@id": `${absUrl(base)}#breadcrumb` },
      mainEntity: { "@id": `${absUrl(base)}#book` },
    }),
    {
      "@type": "Book",
      "@id": `${absUrl(base)}#book`,
      name: book.title,
      url: absUrl(base),
      author: { "@type": "Person", name: book.author, ...(book.author === book.thinker.name && { url: absUrl(`/philosophers/${slug}`) }) },
      ...(book.translator && { translator: { "@type": "Person", name: book.translator } }),
      ...(book.synopsis && { abstract: book.synopsis }),
      dateCreated: isoYear(book.year),
      inLanguage: "en",
      bookFormat: "https://schema.org/EBook",
      wordCount: book.wordCount,
      isAccessibleForFree: true,
      copyrightNotice: "Public domain in the United States",
      image: `${absUrl(base)}/opengraph-image`,
      ...(book.sourceUrl && { isBasedOn: book.sourceUrl }),
      hasPart: book.chapters.map((c) => ({ "@type": "Chapter", name: c.title, position: c.position, url: absUrl(`${base}/${c.position}`) })),
    },
    {
      ...breadcrumbs([["Library", "/library"], [book.thinker.name, `/philosophers/${slug}`], [book.title, base]]),
      "@id": `${absUrl(base)}#breadcrumb`,
    },
  );

  return (
    <div className="tp rd page-container">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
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
          <BookCover title={book.title} author={book.author} thinker={book.thinker} sizes="(min-width: 900px) 300px, 170px" lift={false} className="rd-bk-cover" />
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
            {book.author === book.thinker.name ? (
              <Link href={`/philosophers/${slug}`}>{book.author}</Link>
            ) : (
              <>
                {book.author}, on <Link href={`/philosophers/${slug}`}>{book.thinker.name}</Link>
              </>
            )}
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
            In the public domain in the United States. Text from{" "}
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
