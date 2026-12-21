"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readPlace, subscribePlace } from "@/components/reader/reading-place";
import { readRecent, recentSnapshot, subscribeRecent } from "@/lib/recent";
import type { LibraryBook } from "@/lib/types";
import { eyebrow, muted, smallCaps } from "./parts";
import Thumb from "@/components/layout/Thumb";

type Face = { slug: string; avatarUrl: string };

function subscribe(onChange: () => void) {
  const a = subscribePlace(onChange);
  const b = subscribeRecent(onChange);
  return () => {
    a();
    b();
  };
}

/** Every saved reading place, as one string so the snapshot stays stable between renders. */
function snapshot() {
  try {
    const places: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith("reader:")) places.push(`${k}=${localStorage.getItem(k)}`);
    }
    return `${places.sort().join("|")}#${recentSnapshot()}`;
  } catch {
    return "";
  }
}

/* For a reader who has been here before: the book they were reading, the last thinker they opened and the last
 * path they followed, all from this browser. A first visit shows nothing. */
export default function ContinueRow({ books, faces }: { books: LibraryBook[]; faces: Face[] }) {
  const snap = useSyncExternalStore(subscribe, snapshot, () => "");
  if (!snap) return null;

  let reading: { book: LibraryBook; place: NonNullable<ReturnType<typeof readPlace>> } | null = null;
  for (const book of books) {
    const place = readPlace(book.thinker.slug, book.slug);
    if (place && place.position >= 1 && (!reading || place.at > reading.place.at)) reading = { book, place };
  }
  const recent = readRecent();
  const thinker = recent.find((v) => v.kind === "thinker");
  const path = recent.find((v) => v.kind === "path");
  if (!reading && !thinker && !path) return null;
  const avatar = (slug: string) => faces.find((f) => f.slug === slug)?.avatarUrl ?? "";

  const items = [
    reading && {
      key: "book",
      label: "Reading",
      title: reading.book.title,
      note: `${reading.place.title}${reading.place.progress > 0.02 && reading.place.progress < 0.98 ? `, ${Math.round(reading.place.progress * 100)}% through` : ""}`,
      href: `/philosophers/${reading.book.thinker.slug}/read/${reading.book.slug}/${reading.place.position}#continue`,
      avatar: reading.book.thinker.avatarUrl,
    },
    thinker && {
      key: "thinker",
      label: "Last opened",
      title: thinker.title,
      note: "Back to their page",
      href: `/philosophers/${thinker.slug}`,
      avatar: avatar(thinker.slug),
    },
    path && {
      key: "path",
      label: "Your path",
      title: path.title,
      note: "Pick up the route",
      href: `/paths/${path.slug}`,
      avatar: "",
    },
  ].filter((x) => !!x);

  return (
    <section aria-labelledby="continue-title" className="animate-fade-in border-b border-zinc-950/8 py-6 dark:border-stone-100/10">
      <div className="page-container">
        <h2 id="continue-title" className={`m-0 mb-3 ${eyebrow}`}>
          Where you left off
        </h2>
        <ul className="m-0 grid list-none gap-x-[clamp(1.5rem,3vw,3rem)] gap-y-1 p-0 md:grid-cols-3">
          {items.map((it) => (
            <li key={it.key} className="min-w-0">
              <Link
                href={it.href}
                className="group flex min-h-14 items-center gap-3.5 rounded-[2px] py-1.5 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
              >
                {it.avatar && (
                  <span className="relative block h-12 w-[38px] flex-none overflow-hidden rounded-[2px] bg-zinc-800 shadow-[0_0_0_1px_rgba(9,9,11,0.1)]">
                    <Thumb src={it.avatar} alt="" px={38} className={`object-cover object-[50%_20%] ${muted}`} />
                  </span>
                )}
                <span className="min-w-0">
                  <span className={`block ${smallCaps}`}>{it.label}</span>
                  <span className="block truncate font-serif text-[19px] font-medium italic leading-tight text-zinc-950 underline decoration-transparent underline-offset-4 transition-[text-decoration-color] group-hover:decoration-zinc-950/40 dark:text-stone-100 dark:group-hover:decoration-stone-100/40">
                    {it.title}
                  </span>
                  <span className="block truncate font-sans text-[12.5px] text-slate-500 dark:text-stone-400">{it.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
