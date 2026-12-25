export default function Loading() {
  return (
    <div className="min-h-page grid grid-cols-2 md:grid-cols-[1fr_1.25fr_1fr] content-start animate-pulse" aria-busy="true">
      <div className="h-[60vw] md:h-[63vw] md:max-h-[860px] bg-zinc-950/6 dark:bg-stone-100/6" />
      <div className="hidden md:block" />
      <div className="h-[60vw] md:h-[63vw] md:max-h-[860px] bg-zinc-950/6 dark:bg-stone-100/6" />
    </div>
  );
}
