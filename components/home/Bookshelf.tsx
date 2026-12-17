import Link from "next/link";
import type { LibraryBook } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import BookCover from "@/components/library/BookCover";
import { yearLabel } from "./parts";

/* The books kept in full, as covers: the author's portrait with a paper label, oldest first. */
export default function Bookshelf({ books }: { books: LibraryBook[] }) {
  return (
    <ul className="m-0 p-0 list-none grid grid-cols-2 gap-x-[clamp(0.9rem,2vw,2rem)] gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
      {books.map((b) => (
        <li key={`${b.thinker.slug}/${b.slug}`} className="min-w-0">
          <Link
            href={`/philosophers/${b.thinker.slug}/read/${b.slug}`}
            className="group block rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
          >
            <BookCover title={b.title} thinker={b.thinker} sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw" />
            <p className="mt-3 mb-0 font-sans text-[12.5px] text-slate-500 dark:text-stone-400">
              {[b.year ? yearLabel(b.year) : "", b.wordCount ? `about ${readingTime(b.wordCount)}` : ""].filter(Boolean).join(", ")}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
