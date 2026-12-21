import Image from "next/image";
import Link from "next/link";
import type { SchoolWithPhilosophers } from "@/lib/types";
import { lifeYears, muted } from "@/components/home/parts";
import { SchoolPlate, toRoman, type PlateSchool } from "@/components/schools/plates";
import { headingId, textBlocks } from "@/lib/long-text";

type Neighbour = { slug: string; title: string; numeral: string };

const cinzel = "font-cinzel text-[11px] tracking-[0.22em] uppercase text-slate-500 dark:text-stone-400";
const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

/**
 * A school's page: its thinkers as a frieze of arched portraits in birth order (key thinkers stand taller),
 * the essay beside what they held, then the schools it grew from and led to as plates.
 */
export default function SchoolDetail({
  school,
  numeral,
  parents,
  heirs,
  numerals,
  prev,
  next,
}: {
  school: SchoolWithPhilosophers;
  numeral: string;
  parents: PlateSchool[];
  heirs: PlateSchool[];
  /** Each school's plate number, by slug. */
  numerals: Record<string, string>;
  prev?: Neighbour;
  next?: Neighbour;
}) {
  const key = new Set(school.keyThinkers.map((k) => k._id));
  const members = [...school.philosophers].sort((a, b) => (a.birthYear ?? 0) - (b.birthYear ?? 0));
  const blocks = textBlocks(school.description);

  return (
    <div className="min-h-page page-container pb-24">
      <nav aria-label="Breadcrumb" className="flex gap-2 items-center pt-6 font-sans text-[13px] text-slate-500 dark:text-stone-400">
        <Link href="/schools" className="no-underline hover:text-zinc-950 dark:hover:text-stone-100 min-h-11 inline-flex items-center">
          Schools
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{school.title}</span>
      </nav>

      <header className="text-center pt-[clamp(20px,4vw,40px)]">
        <div className={cinzel}>
          Plate {numeral} · {school.eraRange} · {school.tradition}
        </div>
        <h1 className="mt-4 mb-0 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(3rem,8vw,6rem)] leading-none tracking-[-0.015em]">
          {school.title}
        </h1>
        {school.tagline && (
          <p className="mt-3.5 mb-0 font-serif italic text-[1.35rem] text-zinc-700 dark:text-stone-300">{school.tagline}</p>
        )}
      </header>

      {members.length > 0 && (
        <ul
          aria-label={`Thinkers of ${school.title}`}
          className="relative list-none m-0 mt-11 flex gap-[18px] items-end overflow-x-auto [&>li:first-child]:ms-auto [&>li:last-child]:me-auto snap-x snap-mandatory px-1 pt-1 pb-2.5"
        >
          {members.map((m) => {
            const isKey = key.has(m._id);
            const years = lifeYears(m.birthYear ?? 0, m.deathYear ?? 0);
            return (
              <li key={m._id} className="flex-none w-[150px] snap-center text-center">
                <Link href={`/philosophers/${m.slug}`} className="group block no-underline rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300">
                  <div
                    className={`relative m-2 overflow-hidden rounded-t-[75px] rounded-b-[3px] shadow-[0_0_0_1px_rgba(9,9,11,0.16),0_0_0_7px_rgba(250,250,249,0.85),0_0_0_8px_rgba(9,9,11,0.16)] dark:shadow-[0_0_0_1px_rgba(250,250,249,0.18),0_0_0_7px_rgba(41,37,36,0.85),0_0_0_8px_rgba(250,250,249,0.18)] ${isKey ? "h-[250px]" : "h-[200px]"} ${m.avatarUrl ? "bg-zinc-900" : "grid place-items-center bg-[#f1efea] dark:bg-stone-800"}`}
                  >
                    {m.avatarUrl ? (
                      <Image
                        src={m.avatarUrl}
                        alt=""
                        fill
                        sizes="134px"
                        className={`object-cover object-[50%_20%] ${muted} transition-[filter] duration-300 group-hover:saturate-100`}
                      />
                    ) : (
                      <span aria-hidden="true" className="font-serif italic text-5xl text-zinc-700 dark:text-stone-300">
                        {initial(m.name)}
                      </span>
                    )}
                  </div>
                  <span className="block mt-3.5 font-serif italic font-medium text-[1.12rem] leading-[1.2] text-zinc-950 dark:text-stone-100 group-hover:underline underline-offset-4 decoration-1">
                    {m.name}
                  </span>
                  {isKey && <span aria-hidden="true" className="block w-[18px] h-px bg-zinc-950 dark:bg-stone-100 mx-auto mt-2" />}
                  {isKey && <span className="sr-only">, key thinker</span>}
                  {years && <span className="block mt-1 font-sans text-xs text-slate-500 dark:text-stone-400">{years}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <div className="grid lg:grid-cols-2 gap-x-[72px] gap-y-10 mt-16 pt-11 border-t border-zinc-950/16 dark:border-stone-100/18">
        <div>
          {blocks.map((b, i) =>
            b.kind === "heading" ? (
              <h2 key={i} id={headingId(b.text)} className="m-0 mt-10 mb-4 max-w-[66ch] font-serif italic font-medium text-[1.6rem] leading-tight text-zinc-950 dark:text-stone-100">
                {b.text}
              </h2>
            ) : (
              <p key={i} className="m-0 mb-[1.1em] max-w-[66ch] font-serif text-[1.2rem] leading-[1.75] text-zinc-950 dark:text-stone-100">
                {b.text}
              </p>
            ),
          )}
        </div>
        {school.coreIdeas.length > 0 && (
          <div>
            <h2 className={`${cinzel} m-0 mb-1 font-normal`}>What they held</h2>
            <ol className="list-none m-0 p-0">
              {school.coreIdeas.map((idea, i) => (
                <li key={i} className="py-[18px] border-b border-zinc-950/9 dark:border-stone-100/10 font-serif italic text-[1.35rem] leading-[1.4] text-zinc-950 dark:text-stone-100">
                  <span aria-hidden="true" className="block mb-1.5 font-cinzel not-italic text-[10.5px] tracking-[0.2em] text-slate-500 dark:text-stone-400">
                    {toRoman(i + 1)}
                  </span>
                  {idea}
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>

      <section aria-labelledby="family" className="mt-16">
        <div className="flex items-center gap-3.5 mb-5">
          <h2 id="family" className="m-0 font-serif italic font-medium text-[1.9rem] text-zinc-950 dark:text-stone-100">
            Family
          </h2>
          <span aria-hidden="true" className="flex-1 h-px bg-linear-to-r from-zinc-950/16 dark:from-stone-100/18 to-transparent" />
        </div>
        <div className="grid md:grid-cols-2 gap-x-12 gap-y-7">
          <Kin label="Grew from" schools={parents} numerals={numerals} empty="No earlier school on record: a beginning." />
          <Kin label="Led to" schools={heirs} numerals={numerals} empty="No later school on record yet." />
        </div>
      </section>

      {(prev || next) && (
        <nav aria-label="Other schools" className="grid grid-cols-2 gap-4 mt-[72px] pt-4.5 border-t border-zinc-950/16 dark:border-stone-100/18">
          {prev ? <Step school={prev} label={`← Plate ${prev.numeral}`} /> : <span />}
          {next && <Step school={next} label={`Plate ${next.numeral} →`} end />}
        </nav>
      )}
    </div>
  );
}

function Kin({ label, schools, numerals, empty }: { label: string; schools: PlateSchool[]; numerals: Record<string, string>; empty: string }) {
  return (
    <div>
      <h3 className={`${cinzel} m-0 font-normal`}>{label}</h3>
      {schools.length > 0 ? (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-x-5 gap-y-7 mt-4">
          {schools.map((s) => (
            <SchoolPlate key={s._id} school={s} numeral={numerals[s.slug] ?? ""} small />
          ))}
        </div>
      ) : (
        <p className="mt-4 mb-0 font-serif italic text-[1.15rem] text-zinc-700 dark:text-stone-300">{empty}</p>
      )}
    </div>
  );
}

function Step({ school, label, end = false }: { school: Neighbour; label: string; end?: boolean }) {
  return (
    <Link href={`/schools/${school.slug}`} className={`grid gap-0.5 py-2 no-underline group ${end ? "text-right" : ""}`}>
      <span className={cinzel}>{label}</span>
      <span className="font-serif italic text-[1.4rem] text-zinc-950 dark:text-stone-100 group-hover:underline underline-offset-4 decoration-1">
        {school.title}
      </span>
    </Link>
  );
}
