import Image from "next/image";
import Link from "next/link";
import type { LibraryBook } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import { yearLabel } from "./parts";

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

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
            <div className="relative aspect-[3/4] overflow-hidden rounded-[2px] bg-stone-300 dark:bg-stone-800 shadow-[0_1px_0_rgba(0,0,0,0.04),0_14px_30px_-18px_rgba(0,0,0,0.45)] transition-[translate,box-shadow] duration-300 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-1">
              {b.thinker.avatarUrl ? (
                <Image
                  src={b.thinker.avatarUrl}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 18vw, (min-width: 640px) 30vw, 45vw"
                  className="object-cover object-[50%_18%]"
                />
              ) : (
                <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-serif italic text-7xl text-zinc-500 dark:text-stone-400">
                  {initial(b.thinker.name)}
                </span>
              )}
              <div className="absolute inset-x-[7%] bottom-[6%] bg-[#fafaf9] dark:bg-[#0c0a09] px-[clamp(0.6rem,1vw,0.9rem)] py-[clamp(0.6rem,1vw,0.85rem)]">
                <p className="m-0 font-serif font-medium text-[clamp(0.98rem,1.25vw,1.2rem)] leading-[1.12] text-zinc-950 dark:text-stone-100 [text-wrap:balance]">
                  {b.title}
                </p>
                <p className="mt-1.5 mb-0 font-cinzel text-[0.62rem] tracking-[0.14em] uppercase text-zinc-600 dark:text-stone-300 truncate">
                  {b.thinker.name}
                </p>
              </div>
            </div>
            <p className="mt-3 mb-0 font-sans text-xs text-zinc-500 dark:text-stone-400">
              {[b.year ? yearLabel(b.year) : "", b.wordCount ? `about ${readingTime(b.wordCount)}` : ""].filter(Boolean).join(", ")}
            </p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
