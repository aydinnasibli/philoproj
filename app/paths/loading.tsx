export default function PathsLoading() {
  return (
    <div className="min-h-page page-container pt-[clamp(32px,6vh,72px)] pb-24" aria-busy="true">
      <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">The Living Manuscript · Paths</div>
      <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
        Learning Paths
      </h1>
      <div className="grid gap-[22px] mt-[clamp(90px,10vw,130px)]">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-[156px] rounded-[3px] bg-zinc-950/5 dark:bg-stone-100/5 animate-pulse" />
        ))}
      </div>
    </div>
  );
}
