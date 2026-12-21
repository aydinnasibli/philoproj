const block = "bg-zinc-950/6 dark:bg-stone-100/6 animate-pulse rounded-[2px]";

export default function ProfileLoading() {
  return (
    <div className="page-container py-[clamp(3rem,7vw,6rem)]" aria-busy="true" aria-label="Loading your profile">
      <div className="mx-auto max-w-measure">
        <div className={`${block} w-24 h-3`} />
        <div className="mt-6 flex items-center gap-5">
          <div className={`${block} size-20 rounded-full`} />
          <div className="flex-1">
            <div className={`${block} w-[min(320px,80%)] h-10`} />
            <div className={`${block} w-48 h-3 mt-3`} />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-12">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className={`${block} h-20`} />)}
        </div>
        {Array.from({ length: 3 }).map((_, i) => <div key={i} className={`${block} h-32 mt-10`} />)}
      </div>
    </div>
  );
}
