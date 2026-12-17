import { SchoolPlate, toPlate, toRoman } from "@/components/schools/plates";
import type { SchoolWithPhilosophers } from "@/lib/types";

const SHOWN = 8;

/** The schools the home page shows: the largest of each tradition first, so the world is all there, then the
 *  next largest, kept in the Schools page's order so the plate numbers match. */
function pick(schools: SchoolWithPhilosophers[]) {
  const bySize = [...schools].sort((a, b) => b.philosophers.length - a.philosophers.length);
  const chosen = new Set<SchoolWithPhilosophers>();
  for (const s of bySize) if (![...chosen].some((c) => c.tradition === s.tradition)) chosen.add(s);
  for (const s of bySize) if (chosen.size < SHOWN) chosen.add(s);
  return schools.filter((s) => chosen.has(s)).slice(0, SHOWN);
}

/* A few schools as the Schools page draws them: numbered plates, each a group portrait of its own thinkers.
 * Phones get one row that scrolls sideways in its own box. */
export default function SchoolPlates({ schools }: { schools: SchoolWithPhilosophers[] }) {
  const shown = pick(schools);
  return (
    <ul className="-mx-gutter m-0 flex list-none snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain scroll-px-gutter px-gutter pb-4 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 sm:overflow-visible sm:p-0 lg:grid-cols-4">
      {shown.map((s, i) => (
        <li key={s._id} className={`w-[78vw] max-w-[340px] flex-none snap-start sm:w-auto sm:max-w-none ${i >= 6 ? "sm:max-lg:hidden" : ""}`}>
          <SchoolPlate school={toPlate(s)} numeral={toRoman(schools.indexOf(s) + 1)} />
        </li>
      ))}
    </ul>
  );
}
