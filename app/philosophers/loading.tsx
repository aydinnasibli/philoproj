const pulse = "bg-zinc-950/8 dark:bg-stone-100/8 rounded-sm animate-pulse";

export default function Loading() {
  return (
    <div className="min-h-page pb-[120px]" aria-busy="true" aria-label="Loading thinkers">
      <div className="page-container grid lg:grid-cols-[minmax(0,1fr)_auto] items-end gap-x-16 gap-y-7 pt-[clamp(32px,6vh,72px)] pb-[clamp(24px,4vh,44px)]">
        <div>
          <div className={`${pulse} w-56 h-3`} />
          <div className={`${pulse} w-[clamp(200px,24vw,380px)] h-[clamp(48px,5.5vw,96px)] mt-[18px] mb-5`} />
          <div className={`${pulse} w-full max-w-[52ch] h-4 mb-2.5`} />
          <div className={`${pulse} w-4/5 max-w-[44ch] h-4`} />
        </div>
        <div className="flex gap-[clamp(28px,3vw,48px)]">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`${pulse} w-16 h-12`} />
          ))}
        </div>
      </div>
      <div className="border-y border-zinc-950/10 dark:border-stone-100/10 bg-stone-100/90 dark:bg-stone-950/90">
        <div className="page-container flex flex-col gap-3 py-3.5">
          <div className={`${pulse} h-11 w-full max-w-[500px]`} />
          <div className="flex gap-2 overflow-hidden">
            {[90, 120, 100, 110, 120, 100, 110, 90].map((w, i) => (
              <div key={i} style={{ width: w }} className={`${pulse} shrink-0 h-9 rounded-full`} />
            ))}
          </div>
        </div>
      </div>
      <div className="page-container pt-[clamp(32px,5vh,56px)]">
        <div className={`${pulse} w-72 h-9 mb-6`} />
        <div className="grid gap-x-3 gap-y-5 sm:gap-x-5 sm:gap-y-[26px] grid-cols-2 sm:grid-cols-[repeat(auto-fill,minmax(clamp(172px,11vw,260px),1fr))]">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="p-2 sm:p-2.5 rounded-[3px] border border-zinc-950/7 dark:border-stone-100/8">
              <div className={`${pulse} aspect-[4/5]`} />
              <div className={`${pulse} w-3/4 h-5 mt-3.5`} />
              <div className={`${pulse} w-1/2 h-3 mt-2`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
