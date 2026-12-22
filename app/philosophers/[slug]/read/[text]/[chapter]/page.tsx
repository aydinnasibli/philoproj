import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { absUrl, breadcrumbs, fitTitle, graph, metaDescription, social, webPage } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import { getLibrary, getLineageNodes, getChapterParams, getReaderChapter, getReaderText } from "@/lib/content";
import { suggestAfter } from "@/lib/suggest";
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
  // The chapter's own opening makes each chapter's description different from its siblings'.
  const opening = ch.body
    .split(/\n\s*\n/)
    .find((b) => b.trim() && !/^(## |\^ |\| )/.test(b))
    ?.replace(/^> /gm, "")
    .replace(/_/g, "")
    .replace(/\s+/g, " ")
    .trim();
  const description = metaDescription(`${ch.title} of ${book.title} by ${book.author}, free to read: ${opening ?? ""}`);
  const path = `/philosophers/${slug}/read/${text}/${ch.position}`;
  return {
    title: fitTitle([`${ch.title} · ${book.title} by ${book.author}`, title]),
    description,
    alternates: { canonical: path },
    ...social(title, description, path, { type: "book", image: `/philosophers/${slug}/read/${text}/opengraph-image` }),
  };
}

async function suggestions(slug: string, text: string) {
  const [nodes, books] = await Promise.all([getLineageNodes(), getLibrary()]);
  return suggestAfter(nodes, books, slug).filter((s) => !(s.thinker.slug === slug && s.slug === text));
}

export default async function ChapterPage({ params }: Props) {
  const { slug, text, chapter } = await params;
  const [book, ch] = await Promise.all([getReaderText(slug, text), getReaderChapter(slug, text, toPosition(chapter))]);
  if (!book || !ch) notFound();
  const after = ch.position === book.chapters.length ? await suggestions(slug, text) : [];

  const bookPath = `/philosophers/${slug}/read/${text}`;
  const path = `${bookPath}/${ch.position}`;
  const jsonLd = graph(
    webPage("WebPage", path, `${ch.title} · ${book.title}`, `${ch.title} of ${book.title} by ${book.author}`, {
      breadcrumb: { "@id": `${absUrl(path)}#breadcrumb` },
    }),
    {
      "@type": "Chapter",
      name: ch.title,
      position: ch.position,
      url: absUrl(path),
      wordCount: ch.wordCount,
      isPartOf: {
        "@type": "Book",
        "@id": `${absUrl(bookPath)}#book`,
        name: book.title,
        url: absUrl(bookPath),
        author: { "@type": "Person", name: book.author, ...(book.author === book.thinker.name && { url: absUrl(`/philosophers/${slug}`) }) },
      },
    },
    {
      ...breadcrumbs([["Library", "/library"], [book.title, bookPath], [ch.title, path]]),
      "@id": `${absUrl(path)}#breadcrumb`,
    },
  );

  return (
    <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
    <ChapterReader
      key={ch.position}
      thinker={{ slug, name: book.thinker.name, avatarUrl: book.thinker.avatarUrl }}
      book={{ slug: text, title: book.title, translator: book.translator, startPosition: book.startPosition }}
      chapters={book.chapters}
      chapter={{ position: ch.position, part: ch.part, title: ch.title, wordCount: ch.wordCount }}
      after={after}
    >
      <ChapterText body={ch.body} />
    </ChapterReader>
    </>
  );
}
