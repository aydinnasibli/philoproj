// Skeleton for the reader (a book's contents or one of its chapters): a centred title, then lines of text.
const bar = "rounded-sm bg-zinc-950/6 dark:bg-stone-100/6 animate-pulse";
const LINES = ["w-full", "w-[96%]", "w-[98%]", "w-[90%]", "w-full", "w-[94%]", "w-[72%]"] as const;

export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="page-container pb-24">
      <div className="pt-[22px] flex gap-3 min-h-11 items-center">
        <div className={`${bar} w-24 h-3`} />
        <div className={`${bar} w-32 h-3`} />
      </div>
      <div className="mx-auto max-w-[44rem]">
        <div className="flex flex-col items-center gap-4 mt-[clamp(32px,4.4vw,72px)] mb-14">
          <div className={`${bar} w-28 h-3`} />
          <div className={`${bar} w-[70%] h-12`} />
          <div className={`${bar} w-56 h-3`} />
        </div>
        <div className="flex flex-col gap-3.5">
          {LINES.concat(LINES).map((w, i) => (
            <div key={i} className={`${bar} ${w} h-4`} />
          ))}
        </div>
      </div>
    </div>
  );
}
