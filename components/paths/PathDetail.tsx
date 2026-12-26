"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import SignInButton from "@/components/auth/SignInButton";
import type { LearningPathFull } from "@/lib/types";
import { markStepComplete } from "@/app/progress/actions";
import { nextStation, stationName } from "@/lib/paths";
import { recordVisit } from "@/lib/recent";
import { Face, ghostButton, lifeYears, muted, solidButton } from "@/components/home/parts";
import { GroupPortrait, toRoman, type PlateSchool } from "@/components/schools/plates";
import { LEVEL } from "@/components/paths/PathStrip";
import AddNote from "@/components/my-notes/AddNote";
import SourceList from "@/components/SourceList";

const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();
const paragraphs = (text?: string) => (text ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
const cinzel = "font-cinzel text-[11px] tracking-[0.22em] uppercase text-slate-500 dark:text-stone-400";
const readButton =
  "inline-flex items-center justify-center min-h-[46px] px-[26px] rounded-[2px] border border-zinc-950 dark:border-stone-100 font-cinzel text-[11.5px] tracking-[0.22em] uppercase text-zinc-950 dark:text-stone-100";
const pictureFrame =
  "relative justify-self-center aspect-[4/5] h-[min(62svh,560px)] max-w-[calc(100%-26px)] m-[13px] overflow-hidden shadow-[0_0_0_1px_rgba(9,9,11,0.16),0_0_0_12px_rgba(250,250,249,0.85),0_0_0_13px_rgba(9,9,11,0.16),0_40px_60px_-40px_rgba(9,9,11,0.5)] dark:shadow-[0_0_0_1px_rgba(250,250,249,0.18),0_0_0_12px_rgba(41,37,36,0.85),0_0_0_13px_rgba(250,250,249,0.18)]";

/**
 * A path read one station at a time: each station fills a screen with its thinker's portrait (a school's
 * group portrait, or the reading itself), and a row of faces stays pinned above to jump between them.
 */
export default function PathDetail({
  path,
  schools,
  completedSteps = [],
  isAuthenticated = false,
}: {
  path: LearningPathFull;
  /** The schools the path visits, by slug, for their group portraits and dates. */
  schools: Record<string, PlateSchool>;
  completedSteps?: number[];
  isAuthenticated?: boolean;
}) {
  const total = path.steps.length;
  const [completed, setCompleted] = useState<Set<number>>(() => new Set(completedSteps));
  const [active, setActive] = useState(0);
  const [, startTransition] = useTransition();
  const reel = useRef<HTMLDivElement>(null);
  // Offered to a reader coming back; marking a first station must not push the page down under them.
  const returning = completedSteps.length > 0 && completedSteps.length < total;
  const next = nextStation(completed, total);

  useEffect(() => {
    recordVisit("path", path.slug, path.title);
  }, [path.slug, path.title]);

  // On a full load the stations arrive after the browser has looked for the #station in the address.
  const landed = useRef(false);
  useEffect(() => {
    if (landed.current) return;
    landed.current = true;
    if (/^#station-\d+$/.test(location.hash) && window.scrollY === 0)
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
  }, []);

  // The station in the middle of the screen is the active one in the reel.
  useEffect(() => {
    const scenes = document.querySelectorAll<HTMLElement>("[data-station]");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.station));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    scenes.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // Keep the active face in view inside the reel without moving the page.
  useEffect(() => {
    const box = reel.current;
    const btn = box?.querySelector<HTMLElement>(`[data-go="${active}"]`);
    if (!box || !btn) return;
    box.scrollTo({ left: btn.offsetLeft - box.clientWidth / 2 + btn.offsetWidth / 2, behavior: "smooth" });
  }, [active]);

  function go(i: number) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(`station-${i + 1}`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function markRead(i: number) {
    if (!isAuthenticated || completed.has(i)) return;
    setCompleted((prev) => new Set(prev).add(i));
    startTransition(async () => {
      const res = await markStepComplete(path.slug, i, total).catch(() => null);
      if (!res?.completed) {
        setCompleted((prev) => {
          const next = new Set(prev);
          next.delete(i);
          return next;
        });
      }
    });
  }

  const label = (i: number) => {
    const st = path.steps[i];
    if (st.type === "philosopher" && st.philosopher) return st.philosopher.name;
    if (st.type === "school" && st.school) return st.school.title;
    return "A reading";
  };

  return (
    <div className="page-container pb-24">
      <nav aria-label="Breadcrumb" className="flex gap-2 items-center pt-6 font-sans text-[13px] text-slate-500 dark:text-stone-400">
        <Link href="/paths" className="no-underline hover:text-zinc-950 dark:hover:text-stone-100 min-h-11 inline-flex items-center">
          Paths
        </Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{path.title}</span>
      </nav>

      <header className="grid lg:grid-cols-[minmax(0,1fr)_auto] gap-x-10 gap-y-5 items-end pt-[clamp(20px,3vw,32px)] pb-[34px]">
        <div>
          <h1 className="m-0 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.4rem,5.5vw,4.4rem)] leading-[1.02] tracking-[-0.015em]">
            {path.title}
          </h1>
          <p className="mt-4 mb-0 max-w-[60ch] font-serif text-[clamp(17px,1.35vw,20px)] leading-[1.6] text-zinc-700 dark:text-stone-300">{path.description}</p>
          {returning && (
            <div className="mt-6 flex min-h-[46px] flex-wrap items-center gap-x-5 gap-y-3">
              {next === null ? (
                <span className="font-sans text-sm text-slate-500 dark:text-stone-400">You have read every station.</span>
              ) : (
                <>
                  <button type="button" onClick={() => go(next)} className={`${solidButton} cursor-pointer`}>
                    Continue
                  </button>
                  <span className="font-sans text-sm text-slate-500 dark:text-stone-400">Next: {stationName(path.steps[next])}</span>
                </>
              )}
            </div>
          )}
        </div>
        <p className="m-0 font-sans text-sm leading-relaxed text-slate-500 dark:text-stone-400 lg:text-right">
          {total} stations
          {path.estimatedMinutes > 0 && <><br className="max-lg:hidden" /><span className="lg:hidden"> · </span>about {path.estimatedMinutes} minutes</>}
          <br className="max-lg:hidden" />
          <span className="lg:hidden"> · </span>
          {LEVEL[path.difficulty] ?? path.difficulty}
        </p>
      </header>

      <div className="sticky top-(--mobile-header-h) md:top-0 z-10 -mx-gutter px-gutter py-2.5 bg-stone-100 dark:bg-stone-900 border-y border-zinc-950/9 dark:border-stone-100/10">
        <div className="flex items-center gap-2.5">
          <div ref={reel} className="flex gap-2.5 overflow-x-auto min-w-0 flex-1 [scrollbar-width:none]">
            {path.steps.map((st, i) => (
              <button
                key={i}
                type="button"
                data-go={i}
                onClick={() => go(i)}
                aria-current={active === i ? "step" : undefined}
                className={`flex-none flex items-center gap-2 min-h-11 pl-1 pr-3 rounded-full border font-serif italic text-[15px] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300 ${active === i ? "border-zinc-950/16 dark:border-stone-100/18 bg-stone-50/80 dark:bg-stone-800/70 text-zinc-950 dark:text-stone-100" : "border-transparent text-slate-500 dark:text-stone-400 hover:text-zinc-950 dark:hover:text-stone-100"}`}
              >
                {st.type === "philosopher" && st.philosopher ? (
                  <Face name={st.philosopher.name} avatarUrl={st.philosopher.avatarUrl} px={30} />
                ) : (
                  <span aria-hidden="true" className="grid place-items-center size-[30px] rounded-full bg-[#f1efea] dark:bg-stone-800 font-cinzel not-italic text-[10px] text-zinc-700 dark:text-stone-300 shadow-[inset_0_0_0_1px_rgba(9,9,11,0.16)]">
                    {toRoman(i + 1)}
                  </span>
                )}
                {label(i)}
                {completed.has(i) && (
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" role="img" aria-label="read">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          {isAuthenticated ? (
            <span className="flex-none font-sans text-[12.5px] text-slate-500 dark:text-stone-400 whitespace-nowrap">
              {completed.size} of {total} read
            </span>
          ) : (
            <SignInButton className="max-sm:hidden flex-none min-h-11 font-sans text-[12.5px] text-slate-500 dark:text-stone-400 underline underline-offset-4 decoration-zinc-950/20 hover:text-zinc-950 dark:hover:text-stone-100 cursor-pointer whitespace-nowrap">
              Sign in to keep your place
            </SignInButton>
          )}
        </div>
      </div>

      {path.steps.map((st, i) => {
        const p = st.type === "philosopher" ? st.philosopher : undefined;
        const school = st.type === "school" && st.school ? schools[st.school.slug] : undefined;
        const reading = paragraphs(st.readingContent);
        const when = p ? lifeYears(p.birthYear ?? 0, p.deathYear ?? 0, p.circa) : school ? school.eraRange : "A reading";
        const done = completed.has(i);
        return (
          <section
            key={i}
            id={`station-${i + 1}`}
            data-station={i}
            aria-labelledby={`station-${i + 1}-title`}
            className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-x-[72px] gap-y-8 items-center lg:min-h-[78svh] py-14 border-b border-zinc-950/9 dark:border-stone-100/10 scroll-mt-[calc(var(--mobile-header-h)+72px)] md:scroll-mt-[72px]"
          >
            {p ? (
              <div className={`${pictureFrame} ${p.avatarUrl ? "bg-zinc-900" : "grid place-items-center bg-stone-50/80 dark:bg-stone-900/80"}`}>
                {p.avatarUrl ? (
                  <Image src={p.avatarUrl} alt={p.name} fill sizes="(min-width: 1024px) 420px, 80vw" className={`object-cover object-[50%_20%] ${muted}`} />
                ) : (
                  <span aria-hidden="true" className="font-serif italic text-[7rem] text-slate-500 dark:text-stone-400">{initial(p.name)}</span>
                )}
              </div>
            ) : school ? (
              <div className={`${pictureFrame} p-2.5 bg-stone-50/80 dark:bg-stone-900/80`}>
                <GroupPortrait school={school} sizes="(min-width: 1024px) 300px, 60vw" className="h-full" />
              </div>
            ) : (
              <div className={`${pictureFrame} max-lg:hidden grid place-items-center bg-stone-50/80 dark:bg-stone-900/80 font-serif italic text-[9rem] text-zinc-400 dark:text-stone-600`} aria-hidden="true">
                ¶
              </div>
            )}

            <div>
              <div className={cinzel}>
                Station {toRoman(i + 1)} of {toRoman(total)}
                {when && ` · ${when}`}
              </div>
              <h2 id={`station-${i + 1}-title`} className="mt-3.5 mb-0 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2.2rem,4.5vw,3.6rem)] leading-[1.04]">
                {st.title}
              </h2>
              {st.description && (
                <p className="mt-4 mb-0 max-w-[46ch] font-serif text-[1.3rem] leading-[1.6] text-zinc-700 dark:text-stone-300">{st.description}</p>
              )}
              {p?.hookQuote && (
                <blockquote className="mt-7 mb-0 mx-0 pl-[22px] border-l border-zinc-950 dark:border-stone-100 max-w-[44ch] font-serif italic text-[1.25rem] leading-[1.5] text-zinc-950 dark:text-stone-100">
                  “{p.hookQuote}”
                  <cite className="block mt-2 not-italic font-sans text-[13px] text-slate-500 dark:text-stone-400">{p.name}</cite>
                </blockquote>
              )}
              {reading.length > 0 && (
                <div className="mt-6 max-w-[64ch] px-[22px] py-[18px] rounded-[3px] bg-stone-50/80 dark:bg-stone-900/80 border border-zinc-950/7 dark:border-stone-100/8 font-serif text-[1.12rem] leading-[1.7] text-zinc-950 dark:text-stone-100">
                  {reading.map((r, k) => (
                    <p key={k} className="m-0 mb-[0.8em] last:mb-0">{r}</p>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2.5 mt-[30px]">
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => markRead(i)}
                    aria-pressed={done}
                    disabled={done}
                    className={done ? readButton : `${solidButton} cursor-pointer`}
                  >
                    {done ? "Read ✓" : "Mark as read"}
                  </button>
                )}
                {p && (
                  <Link href={`/philosophers/${p.slug}`} className={ghostButton}>
                    Open {p.name}
                  </Link>
                )}
                {st.school && (
                  <Link href={`/schools/${st.school.slug}`} className={ghostButton}>
                    Open {st.school.title}
                  </Link>
                )}
                <AddNote thinker={p} path={path} title={st.title} className={`${ghostButton} cursor-pointer`} />
              </div>
            </div>
          </section>
        );
      })}

      {path.sources.length > 0 && (
        <section aria-labelledby="sources" className="pt-[clamp(3rem,5vw,5rem)]">
          <h2 id="sources" className="m-0 mb-7 font-serif italic font-medium text-zinc-950 dark:text-stone-100 text-[clamp(2rem,3vw,2.8rem)] leading-[1.08]">Sources</h2>
          <SourceList sources={path.sources} />
        </section>
      )}
    </div>
  );
}
