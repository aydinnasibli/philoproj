import Link from "next/link";
import type { LibraryBook } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import BookCover from "@/components/library/BookCover";
import { yearLabel } from "./parts";

/** Good first books from different traditions. The first six are what a phone shows. */
const FIRST_BOOKS = [
  "laozi/tao-te-ching",
  "marcus-aurelius/meditations",
  "buddha/dhammapada",
  "machiavelli/the-prince",
  "al-ghazali/confessions-of-al-ghazali",
  "plato/symposium",
  "tagore/gitanjali",
  "wollstonecraft/vindication-of-the-rights-of-woman",
  "epictetus/enchiridion",
  "confucius/confucian-analects",
];

/** The shelf for the home page. Filled up from the rest of the library if one of the chosen books is taken down. */
export function firstBooks(books: LibraryBook[]): LibraryBook[] {
  const rank = (b: LibraryBook) => {
    const i = FIRST_BOOKS.indexOf(`${b.thinker.slug}/${b.slug}`);
    return i < 0 ? FIRST_BOOKS.length : i;
  };
  return [...books].sort((a, b) => rank(a) - rank(b)).slice(0, FIRST_BOOKS.length);
}

/* A shelf of books as covers: the author's portrait with a paper label. Whole rows at every width. */
export default function Bookshelf({ books }: { books: LibraryBook[] }) {
  return (
    <ul className="m-0 p-0 list-none grid grid-cols-2 gap-x-[clamp(0.9rem,2vw,2rem)] gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
      {books.map((b) => (
        <li key={`${b.thinker.slug}/${b.slug}`} className="min-w-0 max-sm:nth-[n+7]:hidden sm:max-lg:nth-[n+10]:hidden">
          <Link
            href={`/philosophers/${b.thinker.slug}/read/${b.slug}`}
            className="group block rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
          >
            <BookCover title={b.title} author={b.author} thinker={b.thinker} sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw" />
            <p className="mt-3 mb-0 font-sans text-[12.5px] text-slate-500 dark:text-stone-400">
              {[b.year ? yearLabel(b.year) : "", b.wordCount ? `about ${readingTime(b.wordCount)}` : ""].filter(Boolean).join(", ")}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
