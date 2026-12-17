export default function Loading() {
  return (
    <div className="min-h-page page-container pt-[clamp(32px,6vh,72px)] pb-24" aria-busy="true">
      <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">The Living Manuscript · Schools</div>
      <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
        Schools of Thought
      </h1>
      <div className="h-px bg-zinc-950/9 dark:bg-stone-100/10 mt-[clamp(70px,8vw,110px)]" />
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-x-8 gap-y-12 mt-10">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-[4/3.3] bg-zinc-950/6 dark:bg-stone-100/6" />
            <div className="h-5 w-40 mt-4 bg-zinc-950/6 dark:bg-stone-100/6" />
          </div>
        ))}
      </div>
    </div>
  );
}
