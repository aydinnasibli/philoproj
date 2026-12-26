"use client";

import Link from "next/link";
import { ghostButton, muted } from "@/components/home/parts";
import { Progress, SectionHead } from "@/components/layout/SectionHead";
import Thumb from "@/components/layout/Thumb";
import { nextStation, stationHref, type PathOutline } from "@/lib/paths";
import { useMyPaths } from "./use-my-paths";

/** The paths the reader has started, each with the way back to its next station; the finished ones come last.
 *  Shows nothing, not even the heading of the full list below, until there is one. */
export default function YourPaths({ paths }: { paths: PathOutline[] }) {
  const mine = useMyPaths();
  const started = (mine ?? []).flatMap(({ slug, read }) => {
    const path = paths.find((p) => p.slug === slug);
    return path ? [{ path, read: read.length, next: nextStation(read, path.stations.length) }] : [];
  });
  if (started.length === 0) return null;
  const shown = [...started.filter((s) => s.next !== null), ...started.filter((s) => s.next === null)];

  return (
    <div className="animate-fade-in">
      <section aria-labelledby="your-paths-title" className="mb-[clamp(2.5rem,5vw,4rem)]">
        <SectionHead numeral="I" title="Your paths" id="your-paths-title" />
        <ul className="m-0 p-0 list-none grid gap-4 grid-cols-[repeat(auto-fill,minmax(min(100%,380px),1fr))]">
          {shown.map(({ path, read, next }) => {
            const total = path.stations.length;
            // A school or a reading has no portrait: the last thinker before it stands in.
            const face = path.stations.slice(0, (next ?? total - 1) + 1).findLast((s) => s.avatarUrl)?.avatarUrl;
            return (
              <li
                key={path.slug}
                className="relative min-w-0 grid grid-cols-[88px_minmax(0,1fr)] gap-[18px] p-3.5 rounded-[3px] bg-stone-50/78 dark:bg-stone-900/78 border border-zinc-950/10 dark:border-stone-100/12 transition-colors duration-200 hover:border-zinc-950/25 dark:hover:border-stone-100/28"
              >
                <span aria-hidden="true" className="relative block aspect-[3/4] overflow-hidden rounded-t-[44px] rounded-b-[2px] bg-zinc-900">
                  {face && <Thumb src={face} alt="" px={88} className={`object-cover object-[50%_20%] ${muted}`} />}
                </span>
                <div className="flex min-w-0 flex-col">
                  <h3 className="m-0 font-serif italic font-medium text-[1.4rem] leading-[1.15] text-zinc-950 dark:text-stone-100">{path.title}</h3>
                  <p className="mt-1.5 mb-0 font-sans text-[13.5px] text-zinc-700 dark:text-stone-300">
                    {next === null ? (
                      "Finished"
                    ) : (
                      <>
                        Next: <span className="font-serif italic text-[1.02rem]">{path.stations[next].name}</span>
                      </>
                    )}
                  </p>
                  <div className="mt-3">
                    <Progress value={read / total} />
                  </div>
                  <div className="mt-auto pt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span className="font-sans text-[12.5px] text-slate-500 dark:text-stone-400">
                      {read} of {total} read
                    </span>
                    {/* The link covers the whole card. */}
                    <Link
                      href={next === null ? `/paths/${path.slug}` : stationHref(path.slug, next)}
                      aria-label={`${next === null ? "Read again" : "Continue"}: ${path.title}`}
                      className={`${ghostButton} after:absolute after:inset-0`}
                    >
                      {next === null ? "Read again" : "Continue"}
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
      <SectionHead numeral="II" title="All paths" id="all-paths-title" />
    </div>
  );
}
