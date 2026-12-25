import Image from "next/image";
import Link from "@/components/layout/IntentLink";
import type { SchoolMember, SchoolWithPhilosophers } from "@/lib/types";
import { lifeYears, muted } from "@/components/home/parts";

/* A school drawn as a "plate": a framed group portrait of its thinkers, numbered like the plates of a
 * book. Used by the Schools index, a school's family and a path's school stations. */

export function toRoman(n: number): string {
  const table: [number, string][] = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
  let out = "";
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

/** Who leads the picture: thinkers with a portrait, then key thinkers, then by birth. */
export function plateOrder(school: Pick<SchoolWithPhilosophers, "philosophers" | "keyThinkers">): SchoolMember[] {
  const key = new Set(school.keyThinkers.map((k) => k._id));
  return [...school.philosophers].sort(
    (a, b) =>
      Number(!!b.avatarUrl) - Number(!!a.avatarUrl) ||
      Number(key.has(b._id)) - Number(key.has(a._id)) ||
      (a.birthYear ?? 0) - (b.birthYear ?? 0),
  );
}

/* One arrangement per head count; the first face always gets the large tile. */
const LAYOUT: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-[1.5fr_1fr] grid-rows-2 [&>:first-child]:row-span-2",
  4: "grid-cols-2 grid-rows-2",
  5: "grid-cols-[1.6fr_1fr_1fr] grid-rows-2 [&>:first-child]:row-span-2",
};

/** A thinker's tile in a plate: the portrait, or a name card when there is none. */
function Tile({ member, sizes }: { member: SchoolMember; sizes: string }) {
  if (member.avatarUrl)
    return (
      <div className="relative overflow-hidden bg-zinc-900">
        <Image src={member.avatarUrl} alt="" fill sizes={sizes} className={`object-cover object-[50%_22%] ${muted}`} />
      </div>
    );
  const years = lifeYears(member.birthYear ?? 0, member.deathYear ?? 0, member.circa);
  return (
    <div className="grid place-items-center p-2.5 text-center bg-[#f1efea] dark:bg-stone-800 shadow-[inset_0_0_0_1px_rgba(9,9,11,0.09),inset_0_0_0_6px_#f1efea,inset_0_0_0_7px_rgba(9,9,11,0.09)] dark:shadow-[inset_0_0_0_1px_rgba(250,250,249,0.1),inset_0_0_0_6px_#292524,inset_0_0_0_7px_rgba(250,250,249,0.1)]">
      <span>
        <span className="block font-serif italic font-medium text-[1.15rem] leading-[1.15] text-zinc-950 dark:text-stone-100">{member.name}</span>
        {years && <span className="block mt-1.5 font-cinzel text-[9.5px] tracking-[0.12em] text-slate-500 dark:text-stone-400">{years}</span>}
      </span>
    </div>
  );
}

/** The framed group portrait, filling its box. */
export function GroupPortrait({ school, sizes, className = "" }: { school: Pick<SchoolWithPhilosophers, "philosophers" | "keyThinkers">; sizes: string; className?: string }) {
  const faces = plateOrder(school).slice(0, 5);
  if (faces.length === 0) return <div className={`bg-stone-50/80 dark:bg-stone-900/80 ${className}`} />;
  return (
    <div className={`grid gap-1 ${LAYOUT[faces.length]} ${className}`}>
      {faces.map((m) => (
        <Tile key={m._id} member={m} sizes={sizes} />
      ))}
    </div>
  );
}

/** What a plate needs of a school. */
export type PlateSchool = Pick<SchoolWithPhilosophers, "_id" | "title" | "slug" | "eraRange" | "tagline" | "tradition" | "philosophers" | "keyThinkers">;

export const toPlate = (s: SchoolWithPhilosophers): PlateSchool => ({
  _id: s._id,
  title: s.title,
  slug: s.slug,
  eraRange: s.eraRange,
  tagline: s.tagline,
  tradition: s.tradition,
  philosophers: s.philosophers,
  keyThinkers: s.keyThinkers,
});

export const frame =
  "p-2.5 bg-stone-50/80 dark:bg-stone-900/75 border border-zinc-950/7 dark:border-stone-100/8 shadow-[0_1px_0_rgba(9,9,11,0.07),0_14px_30px_-18px_rgba(9,9,11,0.35)]";

/** A school as a plate that opens its page. `small` drops the tagline, for the family rows. */
export function SchoolPlate({ school, numeral, small = false }: { school: PlateSchool; numeral: string; small?: boolean }) {
  return (
    <Link
      href={`/schools/${school.slug}`}
      className="group block no-underline rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
    >
      <div className={`${frame} transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:shadow-[0_1px_0_rgba(9,9,11,0.07),0_24px_40px_-20px_rgba(9,9,11,0.45)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0`}>
        <GroupPortrait school={school} sizes={small ? "(min-width: 768px) 200px, 50vw" : "(min-width: 768px) 340px, 90vw"} className="aspect-[4/3.3]" />
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 items-baseline pt-3.5 px-0.5">
        <span className="font-cinzel text-[10.5px] tracking-[0.16em] text-slate-500 dark:text-stone-400">{numeral}</span>
        <h3 className={`m-0 font-serif italic font-medium leading-[1.15] text-zinc-950 dark:text-stone-100 ${small ? "text-[1.2rem]" : "text-[1.55rem]"}`}>
          {school.title}
        </h3>
        <span className="col-start-2 mt-0.5 font-sans text-[13px] text-slate-500 dark:text-stone-400">{school.eraRange}</span>
        {!small && school.tagline && (
          <span className="col-start-2 mt-1.5 font-serif text-[1.02rem] text-zinc-700 dark:text-stone-300">{school.tagline}</span>
        )}
      </div>
    </Link>
  );
}
