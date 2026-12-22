"use client";

import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import Thumb from "@/components/layout/Thumb";
import { allHighlights } from "@/components/reader/reading-place";
import { bookId, fresh, useReading, useReadingSnapshot } from "@/components/reader/use-reading";
import type { Suggestion } from "@/lib/suggest";
import type { LibraryBook } from "@/lib/types";
import { eyebrow, muted, textLink } from "./parts";

const DAY = 86_400_000;
/** A passage comes back once it has had time to be forgotten. */
const OLD_ENOUGH = 3 * DAY;

function ago(ms: number): string {
  const days = Math.floor(ms / DAY);
  if (days < 14) return `${days} days ago`;
  const weeks = Math.floor(ms / (7 * DAY));
  if (weeks < 9) return `${weeks} weeks ago`;
  const months = Math.floor(ms / (30.4 * DAY));
  return months < 12 ? `${months} months ago` : months < 24 ? "a year ago" : `${Math.floor(months / 12)} years ago`;
}

/** One of the reader's own passages, a different one each day. */
function passageOfDay(books: LibraryBook[]) {
  const now = Date.now();
  const byId = new Map(books.map((b) => [bookId(b), b]));
  const old = allHighlights()
    .filter((h) => h.at > 0 && now - h.at >= OLD_ENOUGH && h.text.length >= 30)
    .sort((a, b) => a.at - b.at);
  const h = old[Math.floor(now / DAY) % old.length];
  const book = h && byId.get(`${h.thinker}/${h.book}`);
  return book ? { h, book, when: ago(now - h.at) } : null;
}

/* Drawn from what the reader has read here: books linked to the last one, and a passage they marked days or months ago.
 * A first visit shows nothing. */
export default function ForYou({ books, after }: { books: LibraryBook[]; after: Record<string, Suggestion[]> }) {
  const { isSignedIn } = useAuth();
  const snap = useReadingSnapshot();
  const reading = useReading(books);
  if (!snap) return null;

  // The latest book read far enough to go on from.
  let last: LibraryBook | null = null;
  let at = 0;
  for (const b of books) {
    const r = reading.get(bookId(b));
    if (r?.place && (r.chaptersRead > 0 || r.finished) && r.place.at > at && after[b.thinker.slug]?.length) {
      last = b;
      at = r.place.at;
    }
  }
  const next = last ? fresh(after[last.thinker.slug].filter((s) => bookId(s) !== bookId(last)), 3) : [];
  const passage = passageOfDay(books);
  if (next.length === 0 && !passage) return null;
  const finished = !!last && !!reading.get(bookId(last))?.finished;

  return (
    <section aria-label="From your reading" className="animate-fade-in border-b border-zinc-950/8 py-[clamp(1.75rem,3vw,2.75rem)] dark:border-stone-100/10">
      <div className={`page-container grid gap-x-[clamp(2.5rem,6vw,7rem)] gap-y-10 ${next.length && passage ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""}`}>
        {last && next.length > 0 && (
          <div className="min-w-0">
            <h2 className={`m-0 mb-3 ${eyebrow} leading-[1.7]`}>
              Because you {finished ? "read" : "are reading"} {last.title}
            </h2>
            <ul className={`m-0 list-none p-0 ${passage ? "" : "grid gap-x-[clamp(1.5rem,3vw,3rem)] md:grid-cols-3"}`}>
              {next.map((s) => (
                <li key={bookId(s)} className="min-w-0">
                  <Link
                    href={`/philosophers/${s.thinker.slug}/read/${s.slug}`}
                    className="group flex min-h-14 items-center gap-3.5 rounded-[2px] py-2 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
                  >
                    <span className="relative block h-[60px] w-[46px] flex-none overflow-hidden rounded-[2px] bg-zinc-800 shadow-[0_0_0_1px_rgba(9,9,11,0.1)]">
                      {s.thinker.avatarUrl && <Thumb src={s.thinker.avatarUrl} alt="" px={46} className={`object-cover object-[50%_20%] ${muted}`} />}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-serif text-[20px] font-medium italic leading-tight text-zinc-950 underline decoration-transparent underline-offset-4 transition-[text-decoration-color] group-hover:decoration-zinc-950/40 dark:text-stone-100 dark:group-hover:decoration-stone-100/40">
                        {s.title}
                      </span>
                      <span className="mt-0.5 block font-sans text-[13px] leading-snug text-slate-600 dark:text-stone-400">
                        {s.reason}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {passage && (
          // Marked by the reader, so kept out of session replays like their notes.
          <figure className="ph-no-capture m-0 min-w-0 max-w-measure">
            <h2 className={`m-0 mb-3 ${eyebrow} leading-[1.7]`}>You marked this {passage.when}</h2>
            <blockquote className="m-0 line-clamp-6 font-serif text-[clamp(1.2rem,1.6vw,1.5rem)] italic leading-[1.45] text-zinc-900 dark:text-stone-200">
              &ldquo;{passage.h.text}&rdquo;
            </blockquote>
            <figcaption className="mt-3 font-sans text-[13px] text-slate-600 dark:text-stone-400">
              {passage.book.author}, {passage.book.title}
            </figcaption>
            <div className="flex flex-wrap gap-x-6">
              <Link href={`/philosophers/${passage.h.thinker}/read/${passage.h.book}/${passage.h.position}#passage-${passage.h.block}`} className={textLink}>
                Read it in place
              </Link>
              {passage.h.note && isSignedIn && (
                <Link href="/my-notes" className={textLink}>
                  Your note
                </Link>
              )}
            </div>
          </figure>
        )}
      </div>
    </section>
  );
}
