"use client";

import { useState } from "react";
import { SchoolPlate, toRoman, type PlateSchool } from "@/components/schools/plates";

/** Every school as a numbered plate, in order of founding, with a tradition filter above. */
export default function SchoolsIndex({ schools, traditions }: { schools: PlateSchool[]; traditions: string[] }) {
  const [tradition, setTradition] = useState("All");
  const options = ["All", ...traditions];
  const count = (t: string) => (t === "All" ? schools.length : schools.filter((s) => s.tradition === t).length);
  const shown = tradition === "All" ? schools : schools.filter((s) => s.tradition === tradition);

  return (
    <>
      <div role="group" aria-label="Tradition" className="flex flex-wrap gap-x-[22px] gap-y-1 border-b border-zinc-950/9 dark:border-stone-100/10 mt-[clamp(24px,3vw,36px)]">
        {options.map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={t === tradition}
            onClick={() => setTradition(t)}
            className="min-h-11 -mb-px border-b-[1.5px] border-transparent aria-pressed:border-zinc-950 dark:aria-pressed:border-stone-100 font-cinzel text-[11px] tracking-[0.2em] uppercase text-slate-500 dark:text-stone-400 aria-pressed:text-zinc-950 dark:aria-pressed:text-stone-100 hover:text-zinc-950 dark:hover:text-stone-100 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
          >
            {t}
            <span className="ml-1.5 font-sans text-[11px] tracking-normal opacity-70">{count(t)}</span>
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        Showing {shown.length} {shown.length === 1 ? "school" : "schools"}
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-x-8 gap-y-12 mt-10">
        {shown.map((s) => (
          <SchoolPlate key={s._id} school={s} numeral={toRoman(schools.indexOf(s) + 1)} />
        ))}
      </div>
    </>
  );
}
