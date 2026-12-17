const bar = "rounded-[3px] bg-zinc-950/5 dark:bg-stone-100/5 animate-pulse";

export default function LibraryLoading() {
  return (
    <div className="min-h-page page-container pt-[clamp(32px,6vh,72px)] pb-24" aria-busy="true" aria-label="Loading">
      <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">The Living Manuscript · Library</div>
      <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
        The Library
      </h1>
      <div className={`${bar} h-12 mt-[clamp(3rem,6vw,5rem)]`} />
      <div className="grid grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-x-7 gap-y-9 mt-9">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`${bar} aspect-[3/4]`} />
        ))}
      </div>
    </div>
  );
}
