import Link from "@/components/layout/IntentLink";
import type { CSSProperties } from "react";
import { muted, panel } from "./parts";
import Thumb from "@/components/layout/Thumb";

export type SkylineEra = {
  slug: string;
  title: string;
  startYear?: number;
  endYear?: number;
  thinkers: { slug: string; name: string; avatarUrl: string }[];
};

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

/** Era spans as the Thinkers index writes them: "624 – 400 BC", "323 BC – 200 AD", "1450 – 1780". */
function eraYears(e: SkylineEra): string {
  if (e.startYear === undefined || e.endYear === undefined) return "";
  if (e.startYear < 0 && e.endYear < 0) return `${-e.startYear} – ${-e.endYear} BC`;
  if (e.startYear < 0) return `${-e.startYear} BC – ${e.endYear} AD`;
  return `${e.startYear} – ${e.endYear}`;
}

export type SkylineTradition = { tradition: string; eras: SkylineEra[] };

const GAP = "clamp(0.75rem,1.4vw,1.75rem)";
const columnUnits = (e: SkylineEra) => Math.max(2, Math.ceil(Math.sqrt(e.thinkers.length)));

/* Every thinker's face, era by era, oldest first, one skyline per tradition. On wide screens each era
 * is a column as wide as the square root of its size, so the columns rise as the record fills up toward
 * the present. The first tradition's skyline fills the width; the others keep its scale, so a face is
 * the same size in every row. On smaller screens the eras stack, each as one strip of faces that
 * scrolls sideways. */
export default function EraSkyline({ traditions }: { traditions: SkylineTradition[] }) {
  const [main] = traditions;
  if (!main) return null;
  const units = main.eras.reduce((n, e) => n + columnUnits(e), 0);
  const labelled = traditions.length > 1;
  return (
    <div className="flex flex-col gap-[clamp(1.5rem,3vw,2.5rem)]">
      {traditions.map((t, ti) => (
        <section key={t.tradition} aria-label={labelled ? `${t.tradition} tradition` : undefined}>
          {labelled && (
            <h3 className="m-0 mb-3 font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400">
              {t.tradition} tradition
            </h3>
          )}
          <Skyline
            eras={t.eras}
            scaled={ti > 0}
            style={{ "--units": units, "--gaps": `calc(${main.eras.length - 1} * ${GAP})` } as CSSProperties}
          />
        </section>
      ))}
    </div>
  );
}

function Skyline({ eras, scaled, style }: { eras: SkylineEra[]; scaled: boolean; style: CSSProperties }) {
  return (
    <ol
      style={style}
      className={`${panel} m-0 list-none flex flex-col gap-10 p-[clamp(1.25rem,2.4vw,2.5rem)] xl:flex-row xl:items-stretch xl:gap-[clamp(0.75rem,1.4vw,1.75rem)]`}
    >
      {eras.map((e, ei) => {
        // A name opens rightward in a strip; in the skyline, names over the first and last eras open inward.
        const tipSide =
          ei === 0 ? "left-0" : ei === eras.length - 1 ? "left-0 xl:left-auto xl:right-0" : "left-0 xl:left-1/2 xl:-translate-x-1/2";
        const k = columnUnits(e);
        return (
          <li
            key={e.slug}
            className={`min-w-0 flex flex-col xl:justify-end ${scaled ? "xl:[flex:0_0_calc((100%_-_var(--gaps))_*_var(--k)_/_var(--units))]" : "xl:[flex:var(--k)_1_0%]"}`}
            style={{ "--k": k } as CSSProperties}
          >
            <ul
              aria-label={e.title}
              className="order-last xl:order-first m-0 list-none flex gap-1.5 overflow-x-auto -mx-[clamp(1.25rem,2.4vw,2.5rem)] px-[clamp(1.25rem,2.4vw,2.5rem)] scroll-px-[clamp(1.25rem,2.4vw,2.5rem)] -mt-10 pt-10 pb-1 [scrollbar-width:thin] xl:grid xl:overflow-visible xl:mx-0 xl:px-0 xl:mt-0 xl:pt-0 xl:pb-0 xl:grid-cols-[repeat(var(--k),minmax(0,1fr))] xl:gap-[3px]"
            >
              {e.thinkers.map((t) => (
                <li key={t.slug} className="relative w-11 shrink-0 xl:w-auto">
                  <Link
                    href={`/philosophers/${t.slug}`}
                    aria-label={t.name}
                    className="group block relative aspect-square rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
                  >
                    <span className={`absolute inset-0 overflow-hidden rounded-full transition-[scale,box-shadow] duration-200 ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.35] group-hover:z-10 group-hover:shadow-[0_0_0_2px_#fafaf9] dark:group-hover:shadow-[0_0_0_2px_#1c1917] group-focus-visible:scale-[1.35] ${t.avatarUrl ? "bg-zinc-900 shadow-[0_0_0_1px_rgba(9,9,11,0.1)]" : "bg-[#f1efea] dark:bg-stone-800 shadow-[inset_0_0_0_2px_#f1efea,inset_0_0_0_3px_rgba(9,9,11,0.14),0_0_0_1px_rgba(9,9,11,0.2)] dark:shadow-[inset_0_0_0_2px_#292524,inset_0_0_0_3px_rgba(250,250,249,0.14),0_0_0_1px_rgba(250,250,249,0.2)]"}`}>
                      {t.avatarUrl ? (
                        <Thumb src={t.avatarUrl} alt="" px={56} className={`object-cover object-[50%_20%] ${muted} transition-[filter] duration-300 group-hover:saturate-100`} />
                      ) : (
                        <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-serif italic text-[clamp(0.8rem,1.1vw,1.05rem)] text-zinc-700 dark:text-stone-300">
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
            <div className="order-first xl:order-last mb-4 xl:mb-0 xl:mt-5 xl:min-h-[7rem] border-t border-zinc-950/15 dark:border-stone-100/15 pt-3">
              <p className="m-0 font-cinzel text-[11px] leading-[1.45] tracking-[0.16em] uppercase text-zinc-800 dark:text-stone-200">{e.title}</p>
              <p className="mt-1.5 mb-0 font-serif italic text-[15px] leading-[1.3] text-slate-500 dark:text-stone-400">
                {eraYears(e)}
                <span className="sr-only">, </span>
              </p>
              <p className="mt-1 mb-0 font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400">
                {e.thinkers.length} thinkers
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
