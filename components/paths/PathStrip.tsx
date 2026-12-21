import Link from "next/link";
import type { LearningPathFull } from "@/lib/types";
import { muted } from "@/components/home/parts";
import Thumb from "@/components/layout/Thumb";

export const LEVEL: Record<string, string> = {
  beginner: "For beginners",
  intermediate: "Some background helps",
  advanced: "For confident readers",
};

const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

/** A path as a strip of its stations along one thread: arched portraits for thinkers, a named card for a
 *  school, a pilcrow for a reading. */
export default function PathStrip({ path }: { path: LearningPathFull }) {
  return (
    <Link
      href={`/paths/${path.slug}`}
      className="group grid lg:grid-cols-[minmax(0,1fr)_300px] gap-x-10 gap-y-4.5 items-center p-6 rounded-[3px] no-underline bg-stone-50/78 dark:bg-stone-900/78 border border-zinc-950/7 dark:border-stone-100/8 transition-colors duration-200 hover:border-zinc-950/16 dark:hover:border-stone-100/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
    >
      <div aria-hidden="true" className="relative flex items-center gap-[18px] overflow-x-auto lg:overflow-hidden px-1.5 py-1.5">
        <span className="absolute inset-x-0 top-1/2 h-px bg-zinc-700/50 dark:bg-stone-300/40" />
        {path.steps.map((st, i) => {
          if (st.type === "philosopher" && st.philosopher) {
            const p = st.philosopher;
            return (
              <span
                key={i}
                className={`relative flex-none w-[84px] h-[108px] overflow-hidden rounded-t-[42px] rounded-b-[2px] shadow-[0_0_0_4px_#f5f5f4,0_0_0_5px_rgba(9,9,11,0.16)] dark:shadow-[0_0_0_4px_#1c1917,0_0_0_5px_rgba(250,250,249,0.18)] ${p.avatarUrl ? "bg-zinc-900" : "grid place-items-center bg-[#f1efea] dark:bg-stone-800 font-serif italic text-[1.8rem] text-zinc-700 dark:text-stone-300"}`}
              >
                {p.avatarUrl ? <Thumb src={p.avatarUrl} alt="" px={84} className={`object-cover object-[50%_20%] ${muted}`} /> : initial(p.name)}
              </span>
            );
          }
          if (st.type === "school" && st.school)
            return (
              <span key={i} className="relative flex-none grid place-items-center h-[46px] px-3 bg-stone-100 dark:bg-stone-900 shadow-[0_0_0_1px_rgba(63,63,70,0.9)] dark:shadow-[0_0_0_1px_rgba(214,211,209,0.7)] font-serif italic text-base text-zinc-950 dark:text-stone-100 whitespace-nowrap">
                {st.school.title}
              </span>
            );
          return (
            <span key={i} className="relative flex-none grid place-items-center w-[46px] h-[58px] bg-stone-100 dark:bg-stone-900 shadow-[0_0_0_1px_rgba(9,9,11,0.16)] dark:shadow-[0_0_0_1px_rgba(250,250,249,0.18)] font-serif italic text-2xl text-slate-500 dark:text-stone-400">
              ¶
            </span>
          );
        })}
      </div>
      <div className="max-lg:order-first">
        <h2 className="m-0 font-serif italic font-medium text-[1.8rem] leading-[1.12] text-zinc-950 dark:text-stone-100 group-hover:underline underline-offset-[6px] decoration-1">
          {path.title}
        </h2>
        <p className="mt-2 mb-0 font-serif text-[1.05rem] leading-[1.55] text-zinc-700 dark:text-stone-300">{path.description}</p>
        <p className="mt-3 mb-0 font-sans text-[13px] text-slate-500 dark:text-stone-400">
          {path.steps.length} stations{path.estimatedMinutes > 0 && ` · ${path.estimatedMinutes} min`} · {LEVEL[path.difficulty] ?? path.difficulty}
        </p>
      </div>
    </Link>
  );
}
