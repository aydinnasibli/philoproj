import Link from "next/link";
import { Face } from "./parts";

export type HomePath = {
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  stepCount: number;
  faces: { slug: string; name: string; avatarUrl: string }[];
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* The guided paths as a two-column list: who you will meet, what it is about, how long it takes. */
export default function PathList({ paths }: { paths: HomePath[] }) {
  return (
    <ul className="m-0 p-0 list-none grid gap-x-[clamp(2rem,5vw,5rem)] lg:grid-cols-2">
      {paths.map((p) => (
        <li key={p.slug} className="border-t border-zinc-950/12 dark:border-stone-100/12">
          <Link
            href={`/paths/${p.slug}`}
            className="group flex gap-5 py-7 md:gap-7 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center">
                {p.faces.slice(0, 5).map((f, i) => (
                  <Face
                    key={f.slug}
                    name={f.name}
                    avatarUrl={f.avatarUrl}
                    px={44}
                    className={`ring-[3px] ring-stone-100 dark:ring-[#141210] ${i ? "-ml-3" : ""}`}
                  />
                ))}
                {p.faces.length > 5 && (
                  <span className="ml-2 font-sans text-xs text-zinc-500 dark:text-stone-400">+{p.faces.length - 5}</span>
                )}
              </div>
              <h3 className="mt-5 mb-0 font-serif font-medium text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.1] tracking-[-0.015em] text-zinc-950 dark:text-stone-100 underline decoration-transparent underline-offset-[6px] decoration-1 transition-[text-decoration-color] duration-200 group-hover:decoration-current">
                {p.title}
              </h3>
              <p className="mt-2.5 mb-0 max-w-[58ch] font-sans text-[0.95rem] leading-[1.65] text-zinc-600 dark:text-stone-400">
                {p.description}
              </p>
              <p className="mt-3 mb-0 font-sans text-xs text-zinc-500 dark:text-stone-400">
                {capital(p.difficulty)}, {p.stepCount} steps, about {p.estimatedMinutes} minutes
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
