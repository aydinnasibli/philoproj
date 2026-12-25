"use client";

import Link from "@/components/layout/IntentLink";
import { useState } from "react";
import { useAuth } from "@clerk/nextjs";
import { Search } from "lucide-react";
import { found } from "@/lib/find";
import type { LibraryBook } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import { eyebrow, muted, yearLabel } from "@/components/home/parts";
import { bookId, useReading, type BookState } from "@/components/reader/use-reading";
import BookCover from "./BookCover";
import Thumb from "@/components/layout/Thumb";

/*
 * The Library: the reader's own shelf (books started, "On your desk"; saved for later; finished), then every book as a cover, filtered by
 * how long the reader has and grouped by era (or in one grid when sorted another way).
 */

const HOUR = 250 * 60;
const LENGTHS = [
  { key: "all", label: "Any length", fits: () => true },
  { key: "evening", label: "An evening", fits: (w: number) => w < 3 * HOUR },
  { key: "week", label: "A week", fits: (w: number) => w >= 3 * HOUR && w < 10 * HOUR },
  { key: "long", label: "A long read", fits: (w: number) => w >= 10 * HOUR },
] as const;
type LengthKey = (typeof LENGTHS)[number]["key"];
type Sort = "old" | "short" | "az";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";
const bookHref = (b: LibraryBook) => `/philosophers/${b.thinker.slug}/read/${b.slug}`;
/** The years a group's dated books cover ("399 BC — 369 BC"); empty when none is dated. */
const yearSpan = (books: LibraryBook[]) => {
  const years = books.map((b) => b.year).filter((y) => y !== 0);
  if (years.length === 0) return "";
  const [first, last] = [Math.min(...years), Math.max(...years)];
  return first === last ? yearLabel(first) : `${yearLabel(first)} — ${yearLabel(last)}`;
};
const sortTitle = (t: string) => t.replace(/^(The|An|A) /, "");

function SectionHead({ numeral, title, id }: { numeral: string; title: string; id: string }) {
  return (
    <div className="flex items-center gap-3 sm:gap-[18px] mb-[clamp(1.25rem,2.4vw,2rem)]">
      <span
        aria-hidden="true"
        className="flex-none grid place-items-center size-[42px] border border-zinc-950/16 dark:border-stone-100/20 rounded-full font-cinzel text-[12.5px] tracking-[0.06em] text-zinc-700 dark:text-stone-300 bg-stone-50/70 dark:bg-stone-900/70"
      >
        {numeral}
      </span>
      <h2 id={id} className="m-0 font-serif italic font-medium text-[clamp(1.75rem,2.6vw,2.35rem)] leading-[1.05] text-zinc-950 dark:text-stone-100 whitespace-nowrap">
        {title}
      </h2>
      <span aria-hidden="true" className="flex-1 h-px min-w-6 bg-zinc-950/12 dark:bg-stone-100/12" />
    </div>
  );
}

function Progress({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="block h-0.5 rounded-full bg-zinc-950/10 dark:bg-stone-100/12 overflow-hidden">
      <span className="block h-full bg-zinc-700 dark:bg-stone-300" style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}

export default function LibraryCatalogue({ books }: { books: LibraryBook[] }) {
  const [length, setLength] = useState<LengthKey>("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("old");

  const reading = useReading(books);
  const { isSignedIn } = useAuth();
  const progress = (b: LibraryBook) => reading.get(bookId(b))?.progress ?? 0;
  const latest = (at: (r: BookState) => number) => (a: LibraryBook, b: LibraryBook) => at(reading.get(bookId(b))!) - at(reading.get(bookId(a))!);
  const having = (test: (r: BookState) => boolean) => books.filter((b) => reading.has(bookId(b)) && test(reading.get(bookId(b))!));

  // A finished book opened again goes back on the desk.
  const desk = having((r) => !!r.place && r.progress < 0.995 && (!r.doneAt || r.place.at > r.doneAt)).sort(latest((r) => r.place!.at));
  const onDesk = new Set(desk);
  const finished = having((r) => r.finished).filter((b) => !onDesk.has(b)).sort(latest((r) => r.doneAt || r.place!.at));
  // Starting a book takes it off "Want to read" without the reader having to. The shelf belongs to an account.
  const wanted = isSignedIn ? having((r) => r.saved && !r.finished).filter((b) => !onDesk.has(b)).sort(latest((r) => r.savedAt)) : [];
  const numerals = ["I", "II", "III", "IV"];
  const deskNumeral = desk.length ? numerals.shift()! : "";
  const wantedNumeral = wanted.length ? numerals.shift()! : "";
  const finishedNumeral = finished.length ? numerals.shift()! : "";

  const fits = LENGTHS.find((l) => l.key === length)!.fits;
  const q = query.trim();
  const listed = q ? books.filter((b) => found(q, b.title, b.author, b.thinker.name, ...b.otherNames, b.translator)) : books;
  const shown = listed.filter((b) => fits(b.wordCount));
  const sorted =
    sort === "old" ? shown : [...shown].sort(sort === "short" ? (a, b) => a.wordCount - b.wordCount : (a, b) => sortTitle(a.title).localeCompare(sortTitle(b.title)));
  // Neighbouring eras overlap in time, so an era's books are not always next to each other in date order.
  const byEra = new Map<string, LibraryBook[]>();
  for (const b of sorted) byEra.set(b.era, [...(byEra.get(b.era) ?? []), b]);
  const eras = [...byEra].map(([era, inEra]) => ({ era, books: inEra, span: yearSpan(inEra) }));

  const cover = (b: LibraryBook) => {
    const f = progress(b);
    return (
      <li key={`${b.thinker.slug}/${b.slug}`} className="min-w-0">
        <Link href={bookHref(b)} className={`group block no-underline rounded-[2px] ${focusRing}`}>
          <BookCover title={b.title} author={b.author} thinker={b.thinker} sizes="(min-width: 1280px) 14vw, (min-width: 768px) 22vw, 45vw" />
          {f > 0 && (
            <span className="block mt-2.5">
              <Progress value={f} />
            </span>
          )}
          <span className="mt-2.5 flex justify-between gap-2 font-sans text-[12.5px] text-slate-500 dark:text-stone-400">
            <span>{b.year ? yearLabel(b.year) : ""}</span>
            <span>{readingTime(b.wordCount)}</span>
          </span>
          {f > 0 && <span className="sr-only">{Math.round(f * 100)}% read</span>}
        </Link>
      </li>
    );
  };
  const grid = "m-0 p-0 list-none grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-[clamp(1rem,2vw,1.75rem)] gap-y-9";

  return (
    <>
      {desk.length > 0 && (
        <section aria-labelledby="desk-title" className="mt-[clamp(2.5rem,5vw,4rem)]">
          <SectionHead numeral={deskNumeral} title="On your desk" id="desk-title" />
          <ul className="m-0 p-0 list-none grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))]">
            {desk.map((b) => {
              const p = reading.get(bookId(b))!.place!;
              const f = progress(b);
              return (
                <li key={bookId(b)} className="min-w-0">
                  <Link
                    href={`${bookHref(b)}/${p.position}#continue`}
                    className={`grid grid-cols-[88px_minmax(0,1fr)] gap-[18px] p-3.5 rounded-[3px] no-underline bg-stone-50/78 dark:bg-stone-900/78 border border-zinc-950/10 dark:border-stone-100/12 transition-colors duration-200 hover:border-zinc-950/25 dark:hover:border-stone-100/28 ${focusRing}`}
                  >
                    <span className="relative block aspect-[3/4] overflow-hidden rounded-[2px] bg-zinc-900">
                      {b.thinker.avatarUrl && <Thumb src={b.thinker.avatarUrl} alt="" px={88} className={`object-cover object-[50%_18%] ${muted}`} />}
                    </span>
                    <span className="min-w-0">
                      <span className={`${eyebrow} block truncate text-[10px]!`}>{b.author}</span>
                      <span className="block mt-1 font-serif italic font-medium text-[1.4rem] leading-[1.15] text-zinc-950 dark:text-stone-100">{b.title}</span>
                      <span className="block mt-1.5 font-sans text-[13.5px] text-zinc-700 dark:text-stone-300">
                        Stopped in <span className="font-serif italic text-[1.02rem]">{p.title}</span>
                      </span>
                      <span className="block mt-3">
                        <Progress value={f} />
                      </span>
                      <span className="block mt-1.5 font-sans text-[12.5px] text-slate-500 dark:text-stone-400">
                        {Math.round(f * 100)}% read · about {readingTime(b.wordCount * (1 - f))} to go
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {wanted.length > 0 && (
        <section aria-labelledby="wanted-title" className="mt-[clamp(2.5rem,5vw,4rem)]">
          <SectionHead numeral={wantedNumeral} title="Want to read" id="wanted-title" />
          <ul className={grid}>{wanted.map(cover)}</ul>
        </section>
      )}

      {finished.length > 0 && (
        <section aria-labelledby="finished-title" className="mt-[clamp(2.5rem,5vw,4rem)]">
          <SectionHead numeral={finishedNumeral} title="Finished" id="finished-title" />
          <ul className={grid}>{finished.map(cover)}</ul>
        </section>
      )}

      <section aria-labelledby="catalogue-title" className="mt-[clamp(3rem,6vw,5rem)]">
        <SectionHead numeral={numerals[0]} title="The catalogue" id="catalogue-title" />
        <label className="mb-4 flex h-12 max-w-[28rem] items-center gap-2.5 rounded-full border border-zinc-950/12 bg-stone-50/90 px-4 text-stone-500 transition-colors focus-within:border-zinc-950/35 dark:border-stone-100/14 dark:bg-stone-900/90 dark:text-stone-400 dark:focus-within:border-stone-100/35">
          <Search size={17} aria-hidden="true" className="shrink-0" />
          <span className="sr-only">Search the library</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title or author"
            autoComplete="off"
            spellCheck={false}
            className="h-11 min-w-0 flex-1 border-0 bg-transparent font-sans text-base text-zinc-950 outline-0 placeholder:text-stone-500 dark:text-stone-100"
          />
        </label>
        <div className="flex flex-wrap items-center gap-x-7 gap-y-1 border-b border-zinc-950/9 dark:border-stone-100/10">
          <span id="length-label" className="font-serif italic text-[1.15rem] text-zinc-700 dark:text-stone-300 mr-1">
            How long do you have?
          </span>
          <div role="group" aria-labelledby="length-label" className="flex flex-wrap gap-x-7">
            {LENGTHS.map((l) => {
              const on = l.key === length;
              return (
                <button
                  key={l.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setLength(l.key)}
                  className={`min-h-[46px] -mb-px border-b-[1.5px] font-cinzel text-[11px] tracking-[0.2em] uppercase cursor-pointer bg-transparent ${focusRing} ${
                    on ? "border-zinc-950 dark:border-stone-100 text-zinc-950 dark:text-stone-100" : "border-transparent text-slate-500 dark:text-stone-400 hover:text-zinc-950 dark:hover:text-stone-100"
                  }`}
                >
                  {l.label}
                  <span className="ml-1.5 font-sans text-[11px] tracking-normal opacity-70">{listed.filter((b) => l.fits(b.wordCount)).length}</span>
                </button>
              );
            })}
          </div>
          <label className="max-md:w-full max-md:pb-3 md:ml-auto flex items-center gap-2 font-sans text-[13px] text-slate-500 dark:text-stone-400">
            Order
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className={`min-h-10 px-2 rounded-[2px] border border-zinc-950/15 dark:border-stone-100/18 bg-transparent font-sans text-[16px] md:text-[14px] text-zinc-950 dark:text-stone-100 ${focusRing}`}
            >
              <option value="old">Oldest first</option>
              <option value="short">Shortest first</option>
              <option value="az">Title, A–Z</option>
            </select>
          </label>
        </div>

        <p aria-live="polite" className="sr-only">
          {sorted.length} {sorted.length === 1 ? "book" : "books"}
        </p>
        {sorted.length === 0 ? (
          <p className="py-16 font-serif italic text-[1.15rem] text-slate-500 dark:text-stone-400">{q ? `No book matches “${q}”${length === "all" ? "" : " at that length"}.` : "No books of that length yet."}</p>
        ) : sort !== "old" ? (
          <ul className={`${grid} mt-9`}>{sorted.map(cover)}</ul>
        ) : (
          eras.map((g) => (
            <section
              key={g.era}
              aria-label={g.era || "Other books"}
              className="grid md:grid-cols-[170px_minmax(0,1fr)] gap-x-8 gap-y-5 py-9 border-b border-zinc-950/7 dark:border-stone-100/8 last:border-b-0"
            >
              <h3 className="m-0 font-serif italic font-medium text-[1.45rem] leading-[1.15] text-zinc-950 dark:text-stone-100">
                {g.era}
                <small className="block mt-1.5 font-sans not-italic font-normal text-[12.5px] text-slate-500 dark:text-stone-400">
                  {g.books.length} {g.books.length === 1 ? "book" : "books"}
                  {g.span && ` · ${g.span}`}
                </small>
              </h3>
              <ul className={grid}>{g.books.map(cover)}</ul>
            </section>
          ))
        )}
      </section>
    </>
  );
}
