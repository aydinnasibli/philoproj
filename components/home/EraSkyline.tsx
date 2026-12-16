import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { yearLabel } from "./parts";

export type SkylineEra = {
  slug: string;
  title: string;
  startYear?: number;
  endYear?: number;
  thinkers: { slug: string; name: string; avatarUrl: string }[];
};

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

function eraYears(e: SkylineEra): string {
  if (e.startYear === undefined || e.endYear === undefined) return "";
  if (e.startYear < 0 && e.endYear < 0) return `${-e.startYear}–${-e.endYear} BC`;
  if (e.startYear < 0) return `${yearLabel(e.startYear)} – AD ${e.endYear}`;
  return `${e.startYear}–${e.endYear}`;
}

/* Every thinker's face, era by era, oldest first. On wide screens each era is a column as wide as the
 * square root of its size, so the columns rise as the record fills up toward the present. On smaller
 * screens the eras stack, each as one strip of faces that scrolls sideways. */
export default function EraSkyline({ eras }: { eras: SkylineEra[] }) {
  return (
    <ol className="m-0 p-0 list-none flex flex-col gap-10 xl:flex-row xl:items-stretch xl:gap-[clamp(0.75rem,1.4vw,1.75rem)]">
      {eras.map((e, ei) => {
        // A name opens rightward in a strip; in the skyline, names over the first and last eras open inward.
        const tipSide =
          ei === 0 ? "left-0" : ei === eras.length - 1 ? "left-0 xl:left-auto xl:right-0" : "left-0 xl:left-1/2 xl:-translate-x-1/2";
        const k = Math.max(2, Math.ceil(Math.sqrt(e.thinkers.length)));
        return (
          <li
            key={e.slug}
            className="min-w-0 flex flex-col xl:justify-end xl:[flex:var(--k)_1_0%]"
            style={{ "--k": k } as CSSProperties}
          >
            <ul
              aria-label={e.title}
              className="order-last xl:order-first m-0 list-none flex gap-1.5 overflow-x-auto -mx-gutter px-gutter scroll-px-gutter -mt-10 pt-10 pb-1 [scrollbar-width:thin] xl:grid xl:overflow-visible xl:mx-0 xl:px-0 xl:mt-0 xl:pt-0 xl:pb-0 xl:grid-cols-[repeat(var(--k),minmax(0,1fr))] xl:gap-[3px]"
            >
              {e.thinkers.map((t) => (
                <li key={t.slug} className="relative w-11 shrink-0 xl:w-auto">
                  <Link
                    href={`/philosophers/${t.slug}`}
                    aria-label={t.name}
                    className="group block relative aspect-square rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
                  >
                    <span className="absolute inset-0 overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800 transition-[scale,box-shadow] duration-200 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.35] group-hover:z-10 group-hover:shadow-[0_0_0_2px_#fafaf9] dark:group-hover:shadow-[0_0_0_2px_#0c0a09] group-focus-visible:scale-[1.35]">
                      {t.avatarUrl ? (
                        <Image src={t.avatarUrl} alt="" fill sizes="56px" className="object-cover object-[50%_20%]" />
                      ) : (
                        <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-serif italic text-[clamp(0.8rem,1.1vw,1.05rem)] text-zinc-600 dark:text-stone-300">
                          {initial(t.name)}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute bottom-full z-20 mb-2.5 hidden whitespace-nowrap rounded-full bg-zinc-950/90 px-2.5 py-1 font-serif italic text-[14px] text-stone-50 dark:bg-stone-100/95 dark:text-zinc-950 group-hover:block group-focus-visible:block ${tipSide}`}
                    >
                      {t.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="order-first xl:order-last mb-4 xl:mb-0 xl:mt-5 xl:min-h-[6.5rem] border-t border-zinc-950/15 dark:border-stone-100/15 pt-3">
              <p className="m-0 font-serif text-[1.15rem] leading-[1.2] text-zinc-950 dark:text-stone-100">{e.title}</p>
              <p className="mt-1 mb-0 font-sans text-xs text-zinc-500 dark:text-stone-400">
                {eraYears(e)}
                <span className="sr-only">, </span>
                <span className="block">{e.thinkers.length} thinkers</span>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
