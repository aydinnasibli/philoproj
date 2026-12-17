import Link from "next/link";
import { Face, panel, textLink } from "./parts";

export type HomeSchool = {
  slug: string;
  title: string;
  eraRange: string;
  tagline: string;
  members: { slug: string; name: string; avatarUrl: string }[];
};

/* Every school as an index entry, oldest first: its name, its years, a few of its faces. */
export default function SchoolIndex({ schools }: { schools: HomeSchool[] }) {
  return (
    <>
      <ul className={`${panel} m-0 list-none grid gap-x-[clamp(1.5rem,3.5vw,3.5rem)] px-[clamp(1.25rem,2.4vw,2.5rem)] py-[clamp(0.5rem,1vw,1rem)] sm:grid-cols-2 xl:grid-cols-3`}>
        {schools.map((s) => {
          const shown = s.members.filter((m) => m.avatarUrl).slice(0, 4);
          return (
            <li
              key={s.slug}
              className="border-b border-zinc-950/8 dark:border-stone-100/10 max-sm:[&:nth-child(n+13)]:hidden"
            >
              <Link
                href={`/schools/${s.slug}`}
                className="group flex items-start justify-between gap-4 py-5 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
              >
                <div className="min-w-0">
                  <h3 className="m-0 font-serif italic font-medium text-[1.35rem] leading-[1.15] text-zinc-950 dark:text-stone-100 underline decoration-transparent underline-offset-[5px] decoration-1 transition-[text-decoration-color] duration-200 group-hover:decoration-current">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 mb-0 font-cinzel text-[0.6rem] tracking-widest uppercase text-slate-500 dark:text-stone-400">
                    {s.eraRange}
                    {s.members.length > 0 &&
                      `, ${s.members.length} ${s.members.length === 1 ? "thinker" : "thinkers"}`}
                  </p>
                  {s.tagline && (
                    <p className="mt-2 mb-0 max-w-[44ch] font-serif text-[1rem] leading-[1.45] text-zinc-700 dark:text-stone-300">
                      {s.tagline}
                    </p>
                  )}
                </div>
                {shown.length > 0 && (
                  <div
                    className="flex shrink-0 items-center pt-1"
                    aria-hidden="true"
                  >
                    {shown.map((m, i) => (
                      <Face
                        key={m.slug}
                        name={m.name}
                        avatarUrl={m.avatarUrl}
                        px={34}
                        className={`ring-[2.5px] ring-stone-50 dark:ring-stone-900 ${i ? "-ml-2.5" : ""}`}
                      />
                    ))}
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      {/* Phones show the first twelve; the rest are a tap away. */}
      {schools.length > 12 && (
        <p className="sm:hidden mt-6 mb-0">
          <Link href="/schools" className={textLink}>
            See all {schools.length} schools
          </Link>
        </p>
      )}
    </>
  );
}
