import type { Metadata } from "next";
import { collectionPage, social } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import { getLibrary } from "@/lib/content";
import { readingTime } from "@/lib/reading-time";
import LibraryCatalogue from "@/components/library/LibraryCatalogue";

const TITLE = "Read Classic Philosophy Books Free Online";
const description =
  "Read classic works of philosophy free: Plato, Confucius, the Dhammapada, Machiavelli, Kant and more, in public-domain translations.";

export const metadata: Metadata = {
  title: TITLE,
  description,
  alternates: { canonical: "/library" },
  ...social(TITLE, description, "/library"),
};

export default async function LibraryPage() {
  const books = await getLibrary();
  const words = books.reduce((n, b) => n + b.wordCount, 0);
  const jsonLd = collectionPage("/library", "The Library", description, books.map((b) => [`${b.title} by ${b.author}`, `/philosophers/${b.thinker.slug}/read/${b.slug}`]));

  return (
    <div className="min-h-page page-container pt-[clamp(32px,6vh,72px)] pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <header className="grid md:grid-cols-[minmax(0,1fr)_auto] items-end gap-x-12 gap-y-4">
        <div>
          <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">Nousophia · Library</div>
          <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
            The Library
          </h1>
          <p className="m-0 font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300 max-w-[56ch]">
            The books you can read here, in public-domain translations; a few are selections or single volumes, and say so. Pick by the time you have: an evening, a week, or a long read.
          </p>
        </div>
        {books.length > 0 && (
          <p className="m-0 font-serif italic text-[1.05rem] leading-[1.5] text-slate-500 dark:text-stone-400 md:text-right md:max-w-[24ch]">
            {books.length} {books.length === 1 ? "book" : "books"}, about {readingTime(words)} of reading
          </p>
        )}
      </header>

      {books.length === 0 ? (
        <p className="py-24 font-serif italic text-lg text-slate-500 dark:text-stone-400">The shelves are being filled. Come back soon.</p>
      ) : (
        <LibraryCatalogue books={books} />
      )}
    </div>
  );
}
