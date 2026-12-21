"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { readRecent } from "@/lib/recent";
import { eyebrow, solidButton } from "./parts";

const PLACES = [
  { href: "/network", title: "The network", note: "Every thinker on one spiral, newest at the rim. Scroll to travel back in time." },
  { href: "/lineage", title: "The lineage", note: "How the schools grew out of each other, generation by generation." },
  { href: "/philosophers", title: "The thinkers", note: "Every portrait, era by era, with a search and filters." },
  { href: "/schools", title: "The schools", note: "The movements themselves: what each held, and who held it." },
  { href: "/paths", title: "The paths", note: "Guided routes through one question, a few thinkers at a time." },
  { href: "/my-notes", title: "Your notes", note: "What you have written in the margins as you read." },
];

/* The end of the home page: where to go from here, and a door to a thinker this browser hasn't opened yet. */
export default function WhereNext({ slugs }: { slugs: string[] }) {
  const router = useRouter();

  const somewhereNew = () => {
    const seen = new Set(readRecent().flatMap((v) => (v.kind === "thinker" ? [v.slug] : [])));
    const fresh = slugs.filter((s) => !seen.has(s));
    const from = fresh.length ? fresh : slugs;
    const pick = from[Math.floor(Math.random() * from.length)];
    if (pick) router.push(`/philosophers/${pick}`);
  };

  return (
    <section aria-labelledby="next-title" className="overflow-x-clip border-t border-zinc-950/10 py-[clamp(3.5rem,7vw,6.5rem)] dark:border-stone-100/12">
      <div className="page-container">
        <p className={`m-0 ${eyebrow}`}>Where next</p>
        <div className="mt-5 grid gap-x-[clamp(2rem,5vw,6rem)] gap-y-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2
              id="next-title"
              className="m-0 max-w-[16ch] font-serif text-[clamp(2.1rem,4vw,3.75rem)] font-medium italic leading-[1] tracking-[-0.02em] text-zinc-950 dark:text-stone-100"
            >
              Follow a thread you didn&rsquo;t plan to follow
            </h2>
            <p className="mt-4 mb-0 max-w-[40ch] font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300">
              Or let the manuscript choose: it opens a thinker you haven&rsquo;t visited yet.
            </p>
            <button type="button" onClick={somewhereNew} className={`${solidButton} mt-7 cursor-pointer border-0`}>
              Take me somewhere new
            </button>
          </div>
          <ul className="m-0 grid list-none gap-x-[clamp(1.5rem,3vw,3rem)] p-0 sm:grid-cols-2">
            {PLACES.map((p) => (
              <li key={p.href} className="border-t border-zinc-950/12 dark:border-stone-100/14">
                <Link
                  href={p.href}
                  className="group block rounded-[2px] py-4 no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
                >
                  <span className="flex items-baseline justify-between gap-3 font-serif text-[clamp(1.3rem,1.7vw,1.6rem)] font-medium italic leading-tight text-zinc-950 dark:text-stone-100">
                    {p.title}
                    <span aria-hidden="true" className="font-sans text-base not-italic text-zinc-400 transition-transform duration-200 group-hover:translate-x-1 dark:text-stone-500">
                      →
                    </span>
                  </span>
                  <span className="mt-1.5 block max-w-[44ch] font-serif text-[16px] leading-[1.5] text-zinc-700 dark:text-stone-300">{p.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-[clamp(3rem,6vw,5rem)] mb-0 flex flex-wrap gap-x-6 font-sans text-[13px] text-zinc-500 dark:text-stone-400">
          <Link href="/about" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">About</Link>
          <Link href="/contact" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Contact</Link>
          <Link href="/privacy" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Privacy</Link>
          <Link href="/terms" className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">Terms</Link>
        </p>
      </div>
    </section>
  );
}
