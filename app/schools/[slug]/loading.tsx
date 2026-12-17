export default function Loading() {
  return (
    <div className="min-h-page page-container pt-[76px] pb-24 animate-pulse" aria-busy="true">
      <div className="h-3 w-64 mx-auto bg-zinc-950/6 dark:bg-stone-100/6" />
      <div className="h-[72px] w-[min(420px,80%)] mx-auto mt-5 bg-zinc-950/6 dark:bg-stone-100/6" />
      <div className="flex gap-[18px] justify-center items-end mt-14 overflow-hidden">
        {[250, 200, 250, 200, 200].map((h, i) => (
          <div key={i} className="flex-none w-[134px] rounded-t-[67px] rounded-b-[3px] bg-zinc-950/6 dark:bg-stone-100/6" style={{ height: h }} />
        ))}
      </div>
      <div className="grid lg:grid-cols-2 gap-x-[72px] gap-y-4 mt-16 pt-11 border-t border-zinc-950/9 dark:border-stone-100/10">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-4 bg-zinc-950/6 dark:bg-stone-100/6" />
        ))}
      </div>
    </div>
  );
}
