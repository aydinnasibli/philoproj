/** Heads one part of an index page: a numeral, the title and a rule. */
export function SectionHead({ numeral, title, id }: { numeral: string; title: string; id: string }) {
  return (
    <div className="flex items-center gap-3 sm:gap-[18px] mb-[clamp(1.25rem,2.4vw,2rem)]">
      <span
        aria-hidden="true"
        className="flex-none grid place-items-center size-[42px] border border-zinc-950/16 dark:border-stone-100/20 rounded-full font-cinzel text-[12.5px] tracking-[0.06em] text-zinc-700 dark:text-stone-300 bg-stone-50/70 dark:bg-stone-900/70"
      >
        {numeral}
      </span>
      <h2 id={id} className="m-0 font-serif italic font-medium text-[clamp(1.75rem,2.6vw,2.35rem)] leading-[1.05] text-zinc-950 dark:text-stone-100 whitespace-nowrap">
        {title}
      </h2>
      <span aria-hidden="true" className="flex-1 h-px min-w-6 bg-zinc-950/12 dark:bg-stone-100/12" />
    </div>
  );
}

/** A hairline bar, filled from 0 to 1. */
export function Progress({ value }: { value: number }) {
  return (
    <span aria-hidden="true" className="block h-0.5 rounded-full bg-zinc-950/10 dark:bg-stone-100/12 overflow-hidden">
      <span className="block h-full bg-zinc-700 dark:bg-stone-300" style={{ width: `${Math.round(value * 100)}%` }} />
    </span>
  );
}
