import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Face, panel } from "./parts";

export type HomePath = {
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  stepCount: number;
  faces: { slug: string; name: string; avatarUrl: string }[];
};

/* The guided paths as cards: who you will meet, what it is about, how long it takes. */
export default function PathList({ paths }: { paths: HomePath[] }) {
  return (
    <ul className="m-0 p-0 list-none grid gap-4 lg:grid-cols-2">
      {paths.map((p) => (
        <li key={p.slug} className="min-w-0">
          <Link
            href={`/paths/${p.slug}`}
            className={`${panel} group flex h-full flex-col p-[clamp(1.25rem,2vw,2rem)] no-underline transition-[translate,box-shadow,border-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:-translate-y-1 hover:border-zinc-950/12 dark:hover:border-stone-100/14 hover:shadow-[0_18px_40px_-14px_rgba(9,9,11,.22),0_2px_6px_rgba(9,9,11,.04)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300`}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center">
                {p.faces.slice(0, 6).map((f, i) => (
                  <Face
                    key={f.slug}
                    name={f.name}
                    avatarUrl={f.avatarUrl}
                    px={40}
                    className={`ring-[3px] ring-stone-50 dark:ring-stone-900 ${i ? "-ml-2.5" : ""}`}
                  />
                ))}
                {p.faces.length > 6 && (
                  <span className="ml-2 font-sans text-xs text-slate-500 dark:text-stone-400">+{p.faces.length - 6}</span>
                )}
              </div>
              <span className="shrink-0 font-cinzel text-[0.6rem] uppercase tracking-widest bg-stone-100 dark:bg-stone-800 text-slate-500 dark:text-stone-400 px-2.5 py-0.5 rounded-full">
                {p.difficulty}
              </span>
            </div>
            <h3 className="mt-6 mb-0 font-serif italic font-medium text-[clamp(1.5rem,2vw,1.9rem)] leading-[1.12] tracking-[-0.01em] text-zinc-950 dark:text-stone-100">
              {p.title}
            </h3>
            <p className="mt-2.5 mb-0 max-w-[58ch] font-serif text-[17px] leading-[1.55] text-zinc-700 dark:text-stone-300">
              {p.description}
            </p>
            <div className="mt-auto pt-5 flex items-center justify-between gap-4">
              <span className="font-sans text-[10.5px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-stone-400">
                {p.stepCount} steps · about {p.estimatedMinutes} min
              </span>
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="text-zinc-400 transition-[translate,color] duration-200 group-hover:text-zinc-950 dark:group-hover:text-stone-100 group-hover:translate-x-[3px]"
              />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
