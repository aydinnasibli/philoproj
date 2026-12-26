import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { FullSchool, LibraryBook, SchoolMember, ThinkerIndexItem } from "@/lib/types";
import { lifeYears, muted } from "@/components/home/parts";
import { plateOrder, type PlateSchool } from "@/components/schools/plates";
import PlateStage from "@/components/schools/PlateStage";
import SourceList from "@/components/SourceList";
import { schoolBook, type Plate, type TextRun } from "@/lib/school-book";

type Neighbour = { slug: string; title: string };

const ring = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300";
const cinzel = "font-cinzel text-[12px] tracking-[0.16em] uppercase text-zinc-600 dark:text-stone-400";
const paper = "bg-[#eae7e0] dark:bg-stone-800";
const sectionTitle = "m-0 font-serif italic font-medium text-[clamp(2.1rem,3vw,3.1rem)] leading-[1.08] text-balance text-zinc-950 dark:text-stone-100";
const hoverLine = "group-hover:underline decoration-1 underline-offset-[6px]";
const halfPage = "(min-width: 1024px) 48vw, 100vw";

/**
 * A school's page as an open book. The left-hand page holds a plate (the school's thinkers, then a portrait or
 * an idea for each section) while the guide scrolls on the right; on small screens each plate sits above its section.
 */
export default function SchoolDetail({
  school,
  thinkers,
  books,
  parents,
  heirs,
  prev,
  next,
}: {
  school: FullSchool;
  /** Every published thinker, so names in the guide can link to their pages. */
  thinkers: ThinkerIndexItem[];
  /** The books by this school's thinkers that can be read here. */
  books: LibraryBook[];
  parents: PlateSchool[];
  heirs: PlateSchool[];
  prev?: Neighbour;
  next?: Neighbour;
}) {
  const members = plateOrder(school);
  const { intro, sections, plates } = schoolBook(school, members.map((m) => m.slug), thinkers);

  return (
    <div className="min-h-page">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] 2xl:grid-cols-2">
        <div>
          <PlateStage
            sectionIds={sections.map((s) => s.id)}
            plates={[<Mosaic key="all" members={members} />, ...plates.map((p, i) => <PlateLeaf key={i} plate={p} />)]}
          />
          <div className="lg:hidden relative h-[58svh]">
            <Mosaic members={members} />
          </div>
        </div>

        <article className="px-gutter pb-20 lg:border-l border-zinc-950/14 dark:border-stone-100/18 lg:shadow-[inset_26px_0_30px_-26px_rgba(9,9,11,0.22)]">
          <div className="mx-auto max-w-[46rem] 2xl:max-w-[52rem]">
            <header className="lg:min-h-[calc(100dvh-3.5rem)] pt-4 lg:pt-7">
              <nav aria-label="Breadcrumb" className="flex gap-2 items-center font-sans text-[13px] text-zinc-600 dark:text-stone-400">
                <Link href="/schools" className={`no-underline hover:text-zinc-950 dark:hover:text-stone-100 min-h-11 inline-flex items-center rounded-[2px] ${ring}`}>
                  Schools
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{school.title}</span>
              </nav>
              <h1
                className={`mt-4 lg:mt-[clamp(1.5rem,7vh,6rem)] mb-4 -ml-[0.03em] font-serif italic font-medium leading-[0.92] tracking-[-0.03em] text-balance text-zinc-950 dark:text-stone-100 ${
                  school.title.length > 13 ? "text-[clamp(2.7rem,4.6vw,5.4rem)]" : "text-[clamp(3.2rem,6.4vw,7.4rem)]"
                }`}
              >
                {school.title}
              </h1>
              <p className={`m-0 ${cinzel}`}>{school.eraRange}</p>
              <div className="mt-7 grid gap-[0.8em] font-serif text-[clamp(1.3rem,1.6vw,1.7rem)] leading-[1.42] text-pretty text-zinc-950 dark:text-stone-100">
                {intro.map((runs, i) => (
                  <p key={i} className="m-0"><Runs runs={runs} /></p>
                ))}
              </div>
              {sections.length > 0 && (
                <nav aria-label="Contents" className="mt-8">
                  <ol className="list-none m-0 p-0 xl:columns-2 gap-x-9">
                    {sections.map((s) => (
                      <li key={s.id} className="break-inside-avoid">
                        <a href={`#${s.id}`} className={`flex items-center min-h-11 py-1.5 font-serif italic text-[1.25rem] leading-tight text-zinc-700 dark:text-stone-300 hover:text-zinc-950 dark:hover:text-stone-100 hover:underline decoration-1 underline-offset-[5px] rounded-[2px] ${ring}`}>
                          {s.title}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
            </header>

            {sections.map((s, i) => (
              <section key={s.id} aria-labelledby={s.id} className="pt-[clamp(3.5rem,9vh,7rem)]">
                {plates[i] && plates[i] !== plates[i - 1] && (
                  <div className={`lg:hidden relative -mx-(--spacing-gutter) mb-7 ${plates[i].kind === "idea" ? "h-72" : "h-[min(125vw,620px)]"}`}>
                    <PlateLeaf plate={plates[i]} />
                  </div>
                )}
                <h2 id={s.id} className={`${sectionTitle} mb-[0.55em] scroll-mt-[calc(var(--mobile-header-h)+1.5rem)] md:scroll-mt-10`}>
                  {s.title}
                </h2>
                <div className="max-w-[66ch] grid gap-[1.05em] font-serif text-[clamp(1.16rem,0.4vw+0.88rem,1.42rem)] leading-[1.66] text-zinc-700 dark:text-stone-300">
                  {s.paragraphs.map((runs, j) => (
                    <p key={j} className="m-0"><Runs runs={runs} /></p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>
      </div>

      {books.length > 0 && (
        <section aria-labelledby="books" className="page-container pt-[clamp(3.5rem,6vw,6rem)]">
          <h2 id="books" className={sectionTitle}>Read them here</h2>
          <ul className="list-none m-0 p-0 mt-9 flex flex-wrap gap-[clamp(1.4rem,2.6vw,2.75rem)]">
            {books.map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/philosophers/${b.thinker.slug}/read/${b.slug}`}
                  className={`no-underline flex flex-col items-center justify-between text-center w-[clamp(136px,15vw,220px)] aspect-3/4 px-4 pt-6 pb-5 bg-[#fbf8f1] dark:bg-stone-800 border border-zinc-950/14 dark:border-stone-100/18 shadow-[8px_9px_0_-1px_#e7e2d6,8px_9px_0_0_rgba(9,9,11,0.14)] dark:shadow-[8px_9px_0_-1px_#1c1917,8px_9px_0_0_rgba(250,250,249,0.18)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${ring}`}
                >
                  <span className="font-cinzel text-[11px] leading-normal tracking-[0.12em] uppercase text-zinc-600 dark:text-stone-400">{b.author}</span>
                  <span className="font-serif italic font-medium text-[clamp(1.2rem,1.7vw,1.6rem)] leading-[1.12] text-zinc-950 dark:text-stone-100 wrap-anywhere">{b.title}</span>
                  <span className="font-sans text-[12.5px] text-zinc-600 dark:text-stone-400">
                    {b.chapterWords.length} {b.chapterWords.length === 1 ? "chapter" : "chapters"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(parents.length > 0 || heirs.length > 0) && (
        <section aria-labelledby="family" className="page-container pt-[clamp(3.5rem,6vw,6rem)]">
          <h2 id="family" className={sectionTitle}>Before and after {school.title}</h2>
          <div className="mt-7 flex flex-col lg:flex-row gap-x-[clamp(1.75rem,4vw,4.5rem)] gap-y-11">
            <Kin label="Grew from" schools={parents} />
            <Kin label="Led to" schools={heirs} />
          </div>
        </section>
      )}

      {school.sources.length > 0 && (
        <section aria-labelledby="sources" className="page-container pt-[clamp(3.5rem,6vw,6rem)]">
          <h2 id="sources" className={`${sectionTitle} mb-7`}>Sources</h2>
          <SourceList sources={school.sources} />
        </section>
      )}

      {(prev || next) && (
        <nav aria-label="Other schools" className="page-container pt-[clamp(3.5rem,6vw,6rem)] pb-24">
          <div className="flex justify-between gap-5 pt-6 border-t border-zinc-950/14 dark:border-stone-100/18">
            {prev ? <Step school={prev} label="← Earlier" /> : <span />}
            {next && <Step school={next} label="Later →" end />}
          </div>
        </nav>
      )}
    </div>
  );
}

function Runs({ runs }: { runs: TextRun[] }): ReactNode {
  return runs.map((r, i) =>
    r.slug ? (
      <Link
        key={i}
        href={`/philosophers/${r.slug}`}
        className={`text-zinc-950 dark:text-stone-100 underline decoration-1 underline-offset-4 decoration-zinc-950/25 dark:decoration-stone-100/30 hover:decoration-current rounded-[2px] ${ring}`}
      >
        {r.text}
      </Link>
    ) : (
      r.text
    ),
  );
}

/** One plate: a thinker's portrait with their own words under it, or one of the school's ideas. */
function PlateLeaf({ plate }: { plate: Plate }) {
  if (plate.kind === "idea")
    return (
      <div className={`absolute inset-0 grid place-content-center justify-items-center text-center p-[clamp(1.75rem,5vw,6rem)] ${paper}`}>
        <p className={`m-0 mb-6 ${cinzel}`}>What they held</p>
        <p className="m-0 max-w-[13em] font-serif italic text-[clamp(1.75rem,3.8vw,4.25rem)] leading-[1.12] tracking-[-0.015em] text-balance text-zinc-950 dark:text-stone-100">
          {plate.text}
        </p>
      </div>
    );
  const t = plate.thinker;
  return (
    <Link href={`/philosophers/${t.slug}`} className="group absolute inset-0 flex flex-col no-underline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300">
      <span className={`relative flex-1 min-h-0 overflow-hidden ${paper}`}>
        <Image src={t.avatarUrl} alt="" fill sizes={halfPage} className={`object-cover object-[50%_20%] ${muted}`} />
      </span>
      <span className="grid content-center gap-1.5 min-h-[132px] py-4 px-[clamp(1.25rem,2.6vw,2.75rem)] bg-stone-50 dark:bg-stone-900">
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className={`font-serif italic font-medium text-[1.55rem] leading-[1.1] text-zinc-950 dark:text-stone-100 ${hoverLine}`}>{t.name}</span>
          <span className="font-sans text-[13px] text-zinc-600 dark:text-stone-400">{lifeYears(t.birthYear, t.deathYear, t.circa)}</span>
        </span>
        <span className="font-serif italic text-[1.15rem] leading-[1.32] text-zinc-700 dark:text-stone-300 line-clamp-3">
          {t.hookQuote ? `“${t.hookQuote}”` : t.shortSummary}
        </span>
      </span>
    </Link>
  );
}

/** Where each face goes on a 12-column grid: the leader large, two beside it, the rest in rows of up to four. */
function mosaicCells(n: number): string[] {
  if (n === 1) return ["1 / 1 / 2 / 13"];
  if (n === 2) return ["1 / 1 / 2 / 7", "1 / 7 / 2 / 13"];
  if (n === 3) return ["1 / 1 / 3 / 13", "3 / 1 / 4 / 7", "3 / 7 / 4 / 13"];
  if (n === 4) return ["1 / 1 / 2 / 7", "1 / 7 / 2 / 13", "2 / 1 / 3 / 7", "2 / 7 / 3 / 13"];
  const cells = ["1 / 1 / 3 / 9", "1 / 9 / 2 / 13", "2 / 9 / 3 / 13"];
  let left = n - 3;
  const rows = Math.ceil(left / 4);
  for (let r = 0; r < rows; r++) {
    const inRow = Math.ceil(left / (rows - r));
    const span = 12 / inRow;
    for (let c = 0; c < inRow; c++) cells.push(`${3 + r} / ${1 + c * span} / ${4 + r} / ${1 + (c + 1) * span}`);
    left -= inRow;
  }
  return cells;
}

/** The opening plate: every thinker of the school, edge to edge. */
function Mosaic({ members }: { members: SchoolMember[] }) {
  const cells = mosaicCells(members.length);
  return (
    <ul aria-label="Thinkers of this school" className="absolute inset-0 list-none m-0 p-0 grid grid-cols-12 auto-rows-fr gap-[3px]">
      {members.map((m, i) => (
        <li key={m._id} style={{ gridArea: cells[i] }} className="min-w-0 min-h-0">
          <Link
            href={`/philosophers/${m.slug}`}
            title={m.name}
            className={`group relative grid place-items-center w-full h-full overflow-hidden no-underline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300 ${paper}`}
          >
            {m.avatarUrl ? (
              <Image
                src={m.avatarUrl}
                alt={m.name}
                fill
                loading={i === 0 ? "eager" : "lazy"}
                sizes={i === 0 ? halfPage : "(min-width: 1024px) 20vw, 40vw"}
                className={`object-cover object-[50%_20%] ${muted} transition-[filter] duration-300 group-hover:saturate-100`}
              />
            ) : (
              <span className={`p-2.5 text-center font-serif italic text-[clamp(1rem,1.6vw,1.55rem)] leading-[1.1] text-zinc-700 dark:text-stone-300 ${hoverLine}`}>{m.name}</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Kin({ label, schools }: { label: string; schools: PlateSchool[] }) {
  if (schools.length === 0) return null;
  return (
    // Each side takes room in proportion to its schools, so every strip comes out about the same width.
    <div className="min-w-0 basis-0" style={{ flexGrow: Math.min(schools.length, 3) }}>
      <h3 className={`m-0 mb-3.5 font-normal ${cinzel}`}>{label}</h3>
      <ul className="list-none m-0 p-0 grid sm:grid-cols-(--cols) gap-x-[18px] gap-y-8" style={{ "--cols": `repeat(${Math.min(schools.length, 3)}, minmax(0, 1fr))` } as React.CSSProperties}>
        {schools.map((s) => (
          <li key={s._id}>
            <Link href={`/schools/${s.slug}`} className={`group block no-underline rounded-[2px] ${ring}`}>
              <span className="flex gap-0.5 h-[clamp(190px,22vw,380px)] overflow-hidden">
                {plateOrder(s).slice(0, 3).map((m) => (
                  <span key={m._id} className={`relative flex-1 min-w-0 overflow-hidden grid place-items-center ${paper}`}>
                    {m.avatarUrl ? (
                      <Image src={m.avatarUrl} alt="" fill sizes="(min-width: 640px) 15vw, 33vw" className={`object-cover object-[50%_20%] ${muted}`} />
                    ) : (
                      <span className="p-2 text-center font-serif italic text-lg leading-tight text-zinc-700 dark:text-stone-300">{m.name}</span>
                    )}
                  </span>
                ))}
              </span>
              <span className={`block mt-4 font-serif italic font-medium text-[clamp(1.45rem,2vw,2.1rem)] leading-[1.1] text-zinc-950 dark:text-stone-100 ${hoverLine}`}>{s.title}</span>
              <span className="block mt-1 font-sans text-[13px] text-zinc-600 dark:text-stone-400">{s.eraRange}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Step({ school, label, end = false }: { school: Neighbour; label: string; end?: boolean }) {
  return (
    <Link href={`/schools/${school.slug}`} className={`group grid gap-0.5 py-1 no-underline rounded-[2px] ${ring} ${end ? "text-right" : ""}`}>
      <span className="font-sans text-[13px] text-zinc-600 dark:text-stone-400">{label}</span>
      <span className={`font-serif italic font-medium text-[clamp(1.4rem,2vw,2rem)] leading-[1.15] text-zinc-950 dark:text-stone-100 ${hoverLine}`}>{school.title}</span>
    </Link>
  );
}
