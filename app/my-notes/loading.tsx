const block = "bg-zinc-950/6 dark:bg-stone-100/6 animate-pulse rounded-[2px]";

export default function MyNotesLoading() {
  return (
    <div className="min-h-page page-container pb-24" aria-busy="true" aria-label="Loading your notes">
      <div className={`${block} w-40 h-3 mt-8`} />
      <div className={`${block} w-[min(360px,80%)] h-14 mt-8`} />
      <div className={`${block} w-44 h-3 mt-5`} />
      <div className={`${block} w-[min(520px,90%)] h-4 mt-5`} />
      <div className="flex gap-3.5 mt-10 overflow-hidden">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="flex-none w-[122px] p-2">
            <div className={`${block} h-[150px] rounded-t-[61px]`} />
            <div className={`${block} w-16 h-3 mx-auto mt-3`} />
          </div>
        ))}
      </div>
      <div className="mt-7 pb-4 border-b border-zinc-950/16 dark:border-stone-100/18 flex justify-between">
        <div className={`${block} w-[min(420px,60%)] h-10`} />
        <div className={`${block} w-32 h-11`} />
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-[22px] mt-[100px]">
        {Array.from({ length: 4 }).map((_, i) => <div key={i} className={`${block} h-[190px]`} />)}
      </div>
    </div>
  );
}
