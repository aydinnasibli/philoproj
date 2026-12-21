"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronDown, LayoutGrid, List, Search, X } from "lucide-react";
import type { ThinkerIndexItem } from "@/lib/types";
import Thumb from "@/components/layout/Thumb";

export type GalleryEra = { slug: string; title: string; short: string; numeral: string; years: string };

type Props = { thinkers: ThinkerIndexItem[]; eras: GalleryEra[] };
type Sort = "chrono" | "az";
type View = "grid" | "list";

/* ── Formatting ── */

const year = (y: number) => `${Math.abs(y)} ${y < 0 ? "BC" : "AD"}`;
const lifespan = (b: number, d: number) => (b && d ? `${year(b)} — ${year(d)}` : b ? `Born ${year(b)}` : "");
const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0);

/** Wraps the first match of the search in the name with <mark>. */
function highlight(name: string, q: string): ReactNode {
  if (!q) return name;
  const i = fold(name).indexOf(fold(q));
  if (i < 0) return name;
  return (
    <>
      {name.slice(0, i)}
      <mark className="bg-zinc-950/10 dark:bg-stone-100/15 text-inherit rounded-[2px] px-px">{name.slice(i, i + q.length)}</mark>
      {name.slice(i + q.length)}
    </>
  );
}

/* ── Shared styles ── */

const pillBtn =
  "h-9 min-w-9 px-3.5 rounded-full font-sans text-[13.5px] grid place-items-center cursor-pointer transition-colors duration-200 text-zinc-500 dark:text-stone-400 hover:text-zinc-950 dark:hover:text-stone-100 aria-pressed:bg-zinc-950/7 aria-pressed:text-zinc-950 dark:aria-pressed:bg-stone-100/10 dark:aria-pressed:text-stone-100";
const capsuleDivider = "w-px h-6 shrink-0 bg-zinc-950/10 dark:bg-stone-100/12";
const smallCaps = "font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400";

/* ── Pieces ── */

function Portrait({ t, priority }: { t: ThinkerIndexItem; priority: boolean }) {
  return (
    <div className="relative aspect-[4/5] rounded-[2px] overflow-hidden bg-zinc-900">
      {t.avatarUrl ? (
        <Image
          src={t.avatarUrl}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 1600px) 260px, (min-width: 640px) 18vw, 45vw"
          className="object-cover object-[50%_22%] saturate-[.55] contrast-[1.02] transition-[filter,scale] duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:saturate-[.75] group-hover:scale-[1.025]"
        />
      ) : (
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center font-serif italic leading-none text-[clamp(56px,5.6vw,96px)] text-stone-50/85 bg-[radial-gradient(ellipse_at_50%_38%,#303034_0%,#1c1c1f_72%)] before:content-[''] before:absolute before:inset-2.5 before:border before:border-stone-50/12 before:rounded-[1px]"
        >
          {initial(t.name)}
        </span>
      )}
      <span className="absolute left-2.5 bottom-2.5 hidden sm:inline-flex items-center gap-2 h-[30px] px-3 rounded-full bg-zinc-950/82 text-stone-50 font-sans text-xs tracking-[0.02em] opacity-0 translate-y-1.5 transition-[opacity,translate] duration-300 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0">
        {plural(t.connections, "connection")} <ArrowRight size={13} strokeWidth={1.8} aria-hidden="true" />
      </span>
    </div>
  );
}

function ThinkerCard({ t, q, eraShort, priority }: { t: ThinkerIndexItem; q: string; eraShort?: string; priority: boolean }) {
  return (
    <Link
      href={`/philosophers/${t.slug}`}
      className="group flex flex-col p-2 sm:p-2.5 rounded-[3px] no-underline bg-stone-50/92 dark:bg-stone-900/80 border border-zinc-950/7 dark:border-stone-100/8 transition-[translate,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:border-zinc-950/12 hover:shadow-[0_18px_40px_-14px_rgba(9,9,11,.22),0_2px_6px_rgba(9,9,11,.04)] focus-visible:-translate-y-1"
    >
      <Portrait t={t} priority={priority} />
      <div className="flex flex-col flex-1 px-1 sm:px-1.5 pt-3 sm:pt-3.5 pb-1">
        <h3 className="m-0 font-serif italic font-medium text-[clamp(18px,1.45vw,23px)] leading-[1.12] text-zinc-950 dark:text-stone-100">
          {highlight(t.name, q)}
        </h3>
        <p className="m-0 mt-[5px] font-sans text-[12px] sm:text-[12.5px] tracking-[0.01em] text-slate-500 dark:text-stone-400">
          {lifespan(t.birthYear, t.deathYear)}
        </p>
        {t.hookQuote && (
          <p className="m-0 mt-3 font-serif text-[clamp(14.5px,1.05vw,16px)] leading-[1.38] text-zinc-700 dark:text-stone-300 line-clamp-2">
            &ldquo;{t.hookQuote}&rdquo;
          </p>
        )}
        <div className="mt-auto pt-3.5 flex flex-wrap justify-between items-baseline gap-x-2.5 gap-y-1">
          <span className="font-sans text-[10px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400">{t.coreBranch}</span>
          {eraShort && (
            <span className="font-cinzel text-[9.5px] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400 whitespace-nowrap">{eraShort}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

function ThinkerRow({ t, q, eraShort }: { t: ThinkerIndexItem; q: string; eraShort?: string }) {
  return (
    <Link
      href={`/philosophers/${t.slug}`}
      className="group grid items-center gap-4 lg:gap-5 min-h-[68px] px-2 sm:px-3 py-2.5 border-b border-zinc-950/7 dark:border-stone-100/8 rounded-[2px] no-underline transition-colors duration-200 hover:bg-stone-50/95 dark:hover:bg-stone-900/80 grid-cols-[44px_minmax(0,1fr)_20px] md:grid-cols-[44px_minmax(180px,1fr)_minmax(110px,.5fr)_20px] lg:grid-cols-[44px_minmax(180px,1fr)_minmax(110px,.5fr)_minmax(0,1.4fr)_20px] xl:grid-cols-[44px_minmax(200px,1.15fr)_minmax(120px,.55fr)_minmax(0,2fr)_120px_20px]"
    >
      <span className="relative w-11 h-11 rounded-full overflow-hidden grid place-items-center bg-zinc-900 font-serif italic text-lg text-stone-50 shadow-[0_0_0_1px_rgba(9,9,11,0.1)]">
        {t.avatarUrl
          ? <Thumb src={t.avatarUrl} alt="" px={44} className="object-cover saturate-[.55]" />
          : initial(t.name)}
      </span>
      <span className="min-w-0">
        <b className="block font-serif italic font-medium text-[19px] leading-[1.15] text-zinc-950 dark:text-stone-100">{highlight(t.name, q)}</b>
        <small className="block mt-[3px] font-sans text-xs text-slate-500 dark:text-stone-400">
          {lifespan(t.birthYear, t.deathYear)}
          {eraShort && ` · ${eraShort}`}
        </small>
      </span>
      <span className={`hidden md:block ${smallCaps}`}>{t.coreBranch}</span>
      <span className="hidden lg:block font-serif text-[15.5px] text-zinc-700 dark:text-stone-300 truncate">
        {t.hookQuote ? `“${t.hookQuote}”` : ""}
      </span>
      <span className="hidden xl:block font-sans text-[12.5px] text-slate-500 dark:text-stone-400 text-right whitespace-nowrap">
        {plural(t.connections, "connection")}
      </span>
      <ArrowRight size={16} aria-hidden="true" className="text-zinc-400 transition-[translate,color] duration-200 group-hover:text-zinc-950 dark:group-hover:text-stone-100 group-hover:translate-x-[3px]" />
    </Link>
  );
}

function EraHeader({ id, numeral, title, years, count, wide }: { id: string; numeral: string; title: string; years?: string; count: number; wide?: boolean }) {
  return (
    <header className="flex items-baseline gap-3 sm:gap-[18px] mb-5 sm:mb-6">
      <span
        aria-hidden="true"
        className={`flex-none self-center grid place-items-center h-[42px] ${wide ? "px-3.5" : "w-[42px]"} border border-zinc-950/16 dark:border-stone-100/20 rounded-full font-cinzel text-[12.5px] tracking-[0.06em] text-zinc-700 dark:text-stone-300 bg-stone-50/70 dark:bg-stone-900/70`}
      >
        {numeral}
      </span>
      <h2 id={id} className="m-0 font-serif font-medium text-[clamp(24px,2.3vw,36px)] leading-[1.1] tracking-[-0.01em] text-zinc-950 dark:text-stone-100 sm:whitespace-nowrap">
        {title}
      </h2>
      {years && <span className="hidden sm:inline font-serif italic text-[17px] text-slate-500 dark:text-stone-400 whitespace-nowrap">{years}</span>}
      <span className="hidden sm:block flex-1 h-px min-w-6 self-center bg-zinc-950/12 dark:bg-stone-100/12" />
      <span className={`${smallCaps} whitespace-nowrap ml-auto sm:ml-0`}>{plural(count, "thinker")}</span>
    </header>
  );
}

/* ── Capsule controls ── */

function BranchSelect({ value, onChange, branches }: { value: string; onChange: (b: string) => void; branches: [string, number][] }) {
  return (
    <label className="relative flex items-center min-w-0 text-zinc-700 dark:text-stone-300">
      <span className="sr-only">Branch</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none [field-sizing:content] border-0 outline-0 h-11 max-w-[200px] min-w-0 pl-2.5 pr-7 bg-transparent font-sans text-base md:text-sm cursor-pointer truncate rounded-full hover:text-zinc-950 dark:hover:text-stone-100"
      >
        <option value="">All branches</option>
        {branches.map(([b, n]) => (
          <option key={b} value={b}>
            {b} ({n})
          </option>
        ))}
      </select>
      <ChevronDown size={12} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute right-2.5" />
    </label>
  );
}

function SortToggle({ sort, setSort }: { sort: Sort; setSort: (s: Sort) => void }) {
  return (
    <div role="group" aria-label="Sort order" className="flex gap-0.5">
      {(
        [
          ["chrono", "Chronological"],
          ["az", "A–Z"],
        ] as const
      ).map(([key, label]) => (
        <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)} className={`touch-target ${pillBtn}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

function ViewToggle({ view, setView }: { view: View; setView: (v: View) => void }) {
  return (
    <div role="group" aria-label="Layout" className="flex gap-0.5">
      <button type="button" aria-pressed={view === "grid"} aria-label="Portrait grid" onClick={() => setView("grid")} className={`touch-target ${pillBtn} w-10 h-10 px-0`}>
        <LayoutGrid size={16} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <button type="button" aria-pressed={view === "list"} aria-label="Compact list" onClick={() => setView("list")} className={`touch-target ${pillBtn} w-10 h-10 px-0`}>
        <List size={16} strokeWidth={1.7} aria-hidden="true" />
      </button>
    </div>
  );
}

/* ── Page ── */

export default function ThinkerGallery({ thinkers, eras }: Props) {
  const [q, setQ] = useState("");
  const [era, setEra] = useState("");
  const [branch, setBranch] = useState("");
  const [sort, setSort] = useState<Sort>("chrono");
  const [view, setView] = useState<View>("grid");
  const [stuck, setStuck] = useState(false);
  // Tablets leave the search little room inside the capsule, so it gets a shorter placeholder.
  const [tablet, setTablet] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  // /philosophers?branch=Ethics (the branch link on a thinker page) opens with that branch chosen.
  useEffect(() => {
    const b = new URLSearchParams(window.location.search).get("branch");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL after hydration
    if (b && thinkers.some((t) => t.coreBranch === b)) setBranch(b);
  }, [thinkers]);

  const eraBySlug = useMemo(() => Object.fromEntries(eras.map((e) => [e.slug, e])), [eras]);

  const branches = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of thinkers) if (t.coreBranch) counts.set(t.coreBranch, (counts.get(t.coreBranch) ?? 0) + 1);
    return [...counts].sort(([a], [b]) => a.localeCompare(b));
  }, [thinkers]);

  const stats = useMemo(() => {
    const born = thinkers.map((t) => t.birthYear).filter(Boolean);
    const died = thinkers.map((t) => t.deathYear).filter(Boolean);
    const centuries = born.length && died.length ? Math.round((Math.max(...died) - Math.min(...born)) / 100) : 0;
    return [
      [thinkers.length, "Thinkers"],
      [eras.length, "Eras"],
      [centuries, "Centuries"],
    ] as const;
  }, [thinkers, eras]);

  const query = q.trim();
  const pool = useMemo(
    () =>
      thinkers.filter(
        (t) =>
          (!query || [t.name, t.coreBranch, t.hookQuote].some((f) => f && fold(f).includes(fold(query)))) &&
          (!branch || t.coreBranch === branch),
      ),
    [thinkers, query, branch],
  );
  const shown = useMemo(() => pool.filter((t) => !era || t.eraSlug === era), [pool, era]);

  // "/" focuses the search; Escape clears it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      const typing = el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement || (el as HTMLElement | null)?.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 48rem) and (max-width: 63.999rem)");
    const sync = () => setTablet(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Once the capsule floats, it gains an era picker (the era chips have scrolled away).
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([en]) => setStuck(!en.isIntersecting), { rootMargin: "-16px 0px 0px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const scrollToResults = () => {
    const el = sentinelRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
  };

  const resetAll = () => {
    setQ("");
    setEra("");
    setBranch("");
    inputRef.current?.focus();
  };

  const eraChips = [
    { slug: "", label: "All eras", n: pool.length },
    ...eras.map((e) => ({ slug: e.slug, label: e.short, n: pool.filter((t) => t.eraSlug === e.slug).length })),
  ];

  const filters = [era && eraBySlug[era]?.title, branch, query && `matching “${query}”`].filter(Boolean);
  const result =
    shown.length === thinkers.length
      ? `Showing all ${thinkers.length} thinkers`
      : `${shown.length} of ${thinkers.length} thinkers${filters.length ? ` · ${filters.join(" · ")}` : ""}`;

  const block = (list: ThinkerIndexItem[], withEra: boolean, firstIndex: number) =>
    view === "grid" ? (
      <div className="grid gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-[26px] grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(clamp(172px,11vw,260px),1fr))]">
        {list.map((t, i) => (
          <ThinkerCard key={t._id} t={t} q={query} eraShort={withEra ? eraBySlug[t.eraSlug]?.short : undefined} priority={firstIndex + i < 6} />
        ))}
      </div>
    ) : (
      <div className="border-t border-zinc-950/12 dark:border-stone-100/12">
        {list.map((t) => (
          <ThinkerRow key={t._id} t={t} q={query} eraShort={withEra ? eraBySlug[t.eraSlug]?.short : undefined} />
        ))}
      </div>
    );

  let body: ReactNode;
  if (!shown.length) {
    body = (
      <div className="mt-16 mx-auto max-w-[34rem] text-center px-6 sm:px-8 py-12 border border-zinc-950/7 dark:border-stone-100/8 rounded-[3px] bg-stone-50/85 dark:bg-stone-900/80">
        <div aria-hidden="true" className="flex items-center gap-3 w-[140px] mx-auto mb-[22px]">
          <i className="flex-1 h-px bg-linear-to-r from-transparent to-zinc-600/35" />
          <b className="w-1.5 h-1.5 rounded-full bg-zinc-500/80" />
          <i className="flex-1 h-px bg-linear-to-l from-transparent to-zinc-600/35" />
        </div>
        <h2 className="m-0 mb-2.5 font-serif italic font-medium text-[30px] leading-[1.1] text-zinc-950 dark:text-stone-100">
          No thinker matches{query ? ` “${query}”` : " these filters"}
        </h2>
        <p className="m-0 mb-6 font-serif text-[17px] leading-[1.55] text-zinc-700 dark:text-stone-300">
          Try a surname, a branch such as <em>Ethics</em> or <em>Logic</em>, or a phrase from a quotation.
        </p>
        <button
          type="button"
          onClick={resetAll}
          className="inline-flex items-center h-[46px] px-[18px] rounded-[2px] border border-zinc-950/15 dark:border-stone-100/15 bg-transparent font-sans text-sm cursor-pointer transition-colors hover:bg-stone-50 hover:border-zinc-950/28 dark:hover:bg-stone-800"
        >
          Clear search and filters
        </button>
      </div>
    );
  } else if (sort === "az") {
    const list = [...shown].sort((a, b) => a.name.localeCompare(b.name));
    body = (
      <section aria-labelledby="era-az" className="pt-[clamp(32px,5vh,56px)]">
        <EraHeader id="era-az" numeral="A–Z" title="A to Z" count={list.length} wide />
        {block(list, true, 0)}
      </section>
    );
  } else {
    let index = 0;
    body = eras.map((e) => {
      const list = shown.filter((t) => t.eraSlug === e.slug).sort((a, b) => a.birthYear - b.birthYear);
      if (!list.length) return null;
      const first = index;
      index += list.length;
      return (
        <section key={e.slug} id={`era-${e.slug}`} aria-labelledby={`era-h-${e.slug}`} className="pt-[clamp(32px,5vh,56px)] scroll-mt-[100px]">
          <EraHeader id={`era-h-${e.slug}`} numeral={e.numeral} title={e.title} years={e.years} count={list.length} />
          {block(list, false, first)}
        </section>
      );
    });
  }

  return (
    <div className="min-h-page pb-[120px]">
      {/* Header */}
      <header className="page-container grid lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-x-16 gap-y-7 pt-[clamp(32px,6vh,72px)] pb-[clamp(24px,4vh,44px)]">
        <div>
          <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">Nousophia · Index</div>
          <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
            Thinkers
          </h1>
          <p className="m-0 font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300 max-w-[52ch]">
            Every mind that shaped the world’s philosophical traditions, from the pre-Socratics and Confucius to the twentieth century. Open any portrait to read their entry.
          </p>
        </div>
        <dl className="flex gap-[clamp(28px,3vw,48px)] m-0 pb-1">
          {stats.map(([n, label]) => (
            <div key={label} className="flex flex-col-reverse gap-1.5">
              <dt className={smallCaps}>{label}</dt>
              <dd className="m-0 font-serif italic text-[clamp(34px,3vw,48px)] leading-none text-zinc-950 dark:text-stone-100">{n}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div ref={sentinelRef} aria-hidden="true" className="h-px -mb-px" />

      {/* Floating search capsule */}
      <div role="search" aria-label="Find thinkers" className="md:sticky md:top-4 z-20 page-container pointer-events-none">
        <div
          className={`pointer-events-auto flex items-center gap-3.5 w-full max-w-[1000px] md:transition-[margin-inline-start,border-color] md:duration-500 md:ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none ${
            stuck ? "md:ms-[max(0px,calc((100%-1000px)/2))]" : ""
          } h-[60px] pl-[22px] pr-2.5 md:pr-2.5 rounded-full bg-stone-50/94 dark:bg-stone-900/92 backdrop-blur-md border border-zinc-950/8 dark:border-stone-100/10 shadow-[0_18px_40px_-22px_rgba(9,9,11,.35),0_2px_6px_rgba(9,9,11,.04)] transition-colors focus-within:border-zinc-950/20 dark:focus-within:border-stone-100/25`}>
          <label className="flex flex-1 min-w-0 items-center gap-3 text-stone-500 dark:text-stone-400">
            <Search size={18} aria-hidden="true" className="shrink-0" />
            <span className="sr-only">Search thinkers</span>
            <input
              ref={inputRef}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && q) {
                  e.preventDefault();
                  setQ("");
                }
              }}
              placeholder={tablet ? "Search thinkers" : "Search by name, branch or quote"}
              autoComplete="off"
              className="flex-1 min-w-0 h-11 border-0 outline-0 bg-transparent font-sans text-base text-zinc-950 dark:text-stone-100 placeholder:text-stone-500 [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQ("");
                  inputRef.current?.focus();
                }}
                className="touch-target grid place-items-center w-8 h-8 rounded-full cursor-pointer text-stone-500 hover:bg-zinc-950/6 hover:text-zinc-950 dark:hover:bg-stone-100/8 dark:hover:text-stone-100"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </label>

          {stuck && (
            <>
              <span aria-hidden="true" className={`hidden lg:block ${capsuleDivider}`} />
              <label className="hidden lg:flex relative items-center text-zinc-950 dark:text-stone-100">
                <span className="sr-only">Era</span>
                <select
                  value={era}
                  onChange={(e) => {
                    setEra(e.target.value);
                    scrollToResults();
                  }}
                  className="appearance-none [field-sizing:content] border-0 outline-0 h-11 max-w-[200px] pl-2.5 pr-7 bg-transparent font-cinzel text-[10.5px] tracking-[0.14em] uppercase cursor-pointer truncate"
                >
                  {eraChips.map(({ slug, label, n }) => (
                    <option key={slug || "all"} value={slug} disabled={n === 0 && era !== slug}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={12} strokeWidth={2} aria-hidden="true" className="pointer-events-none absolute right-2.5" />
              </label>
            </>
          )}

          <div className="hidden md:contents">
            <span aria-hidden="true" className={`hidden lg:block ${capsuleDivider}`} />
            <BranchSelect value={branch} onChange={setBranch} branches={branches} />
            <span aria-hidden="true" className={`hidden lg:block ${capsuleDivider}`} />
            <SortToggle sort={sort} setSort={setSort} />
            <span aria-hidden="true" className={`hidden lg:block ${capsuleDivider}`} />
            <ViewToggle view={view} setView={setView} />
          </div>
        </div>
      </div>

      {/* Phones: the rest of the controls under the capsule */}
      <div className="md:hidden page-container flex flex-wrap items-center gap-x-3 gap-y-2 mt-3">
        <BranchSelect value={branch} onChange={setBranch} branches={branches} />
        <div className="flex items-center gap-2 ml-auto">
          <SortToggle sort={sort} setSort={setSort} />
          <ViewToggle view={view} setView={setView} />
        </div>
      </div>

      <div className="page-container">
        <div role="group" aria-label="Filter by era" className="flex gap-1 mt-3 md:mt-4 md:ml-2 overflow-x-auto md:flex-wrap md:overflow-visible -mx-(--spacing-gutter) px-(--spacing-gutter) md:mx-0 md:px-0 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {eraChips.map(({ slug, label, n }) => (
            <button
              key={slug || "all"}
              type="button"
              aria-pressed={era === slug}
              disabled={n === 0 && era !== slug}
              onClick={() => {
                setEra(slug);
                scrollToResults();
              }}
              className="relative shrink-0 inline-flex items-center gap-2 h-11 md:h-9 px-3.5 rounded-full border border-transparent bg-transparent font-cinzel text-[10.5px] tracking-[0.14em] uppercase text-zinc-500 dark:text-stone-400 cursor-pointer whitespace-nowrap transition-colors duration-200 hover:text-zinc-950 hover:bg-zinc-950/4 dark:hover:text-stone-100 dark:hover:bg-stone-100/6 md:after:content-[''] md:after:absolute md:after:inset-x-0 md:after:-inset-y-1 aria-pressed:bg-stone-50 aria-pressed:border-zinc-950/18 aria-pressed:text-zinc-950 aria-pressed:shadow-[0_1px_2px_rgba(9,9,11,.06)] dark:aria-pressed:bg-stone-900 dark:aria-pressed:border-stone-100/20 dark:aria-pressed:text-stone-100 disabled:opacity-45 disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-zinc-500"
            >
              <span className="leading-none -mr-[0.14em]">{label}</span>
              <em className="font-serif italic text-sm leading-none tracking-normal normal-case text-stone-400 dark:text-stone-500">{n}</em>
            </button>
          ))}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">{result}</p>
      <div className="page-container">
        {body}
      </div>
    </div>
  );
}
