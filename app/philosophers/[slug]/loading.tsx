// Skeleton in the shape of the thinker page: breadcrumb, the "before" row, portrait + name, the "after" row,
// the life-and-times panel, then tabs beside the rail.
const bar = "rounded-sm bg-zinc-950/6 dark:bg-stone-100/6 animate-pulse";
const LINES = ["w-full", "w-[94%]", "w-[97%]", "w-[86%]", "w-[92%]", "w-[70%]"] as const;

function TileRow() {
  return (
    <div className="flex flex-wrap justify-center gap-x-[clamp(16px,2.6vw,72px)] gap-y-2">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-3 min-h-16">
          <div className={`${bar} w-[52px] h-[52px] rounded-full`} />
          <div className="flex flex-col gap-2">
            <div className={`${bar} w-28 h-4`} />
            <div className={`${bar} w-20 h-3`} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading thinker" className="page-container pb-24">
      <div className="pt-[22px] flex gap-3 min-h-11 items-center">
        <div className={`${bar} w-16 h-3`} />
        <div className={`${bar} w-24 h-3`} />
      </div>

      <div className="flex flex-col items-center pt-[clamp(14px,1.4vw,24px)] pb-[clamp(36px,3.4vw,56px)]">
        <div className={`${bar} w-56 h-3 mb-4`} />
        <TileRow />
        <div className="flex flex-col items-center gap-4 my-[clamp(48px,4.4vw,80px)]">
          <div className={`${bar} w-[clamp(132px,9.4vw,230px)] aspect-[4/5] rounded-[3px]`} />
          <div className={`${bar} w-[min(80vw,360px)] h-[clamp(52px,5.6vw,110px)]`} />
          <div className={`${bar} w-48 h-3.5`} />
          <div className="flex flex-wrap justify-center gap-2.5 mt-3">
            <div className={`${bar} w-56 h-[46px]`} />
            <div className={`${bar} w-32 h-[46px]`} />
            <div className={`${bar} w-24 h-[46px]`} />
          </div>
        </div>
        <TileRow />
      </div>

      <div className="rounded-[4px] border border-zinc-950/7 dark:border-stone-100/8 p-[clamp(24px,2.4vw,40px)] flex flex-col gap-4">
        <div className={`${bar} w-24 h-3`} />
        <div className={`${bar} w-72 max-w-full h-8`} />
        {[0, 1, 2, 3].map((i) => <div key={i} className={`${bar} w-full h-3`} />)}
      </div>

      <div className="grid gap-y-12 items-start pt-[clamp(48px,4.6vw,72px)] min-[1101px]:grid-cols-[minmax(0,52rem)_clamp(330px,27vw,500px)] min-[1101px]:justify-between">
        <div className="flex flex-col gap-2.5">
          <div className={`${bar} w-80 max-w-full h-9 mb-6`} />
          {LINES.map((w, i) => <div key={i} className={`${bar} ${w} h-4`} />)}
        </div>
        <div className="rounded-[4px] border border-zinc-950/7 dark:border-stone-100/8 p-[22px] flex flex-col gap-3.5">
          <div className={`${bar} w-24 h-3`} />
          <div className={`${bar} w-3/4 h-8`} />
          <div className={`${bar} w-full h-[50px]`} />
        </div>
      </div>
    </div>
  );
}
