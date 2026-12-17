export default function PathDetailLoading() {
  return (
    <div className="page-container pt-16 pb-24 animate-pulse" aria-busy="true">
      <div className="h-14 w-[min(640px,90%)] bg-zinc-950/6 dark:bg-stone-100/6" />
      <div className="h-4 w-[min(520px,80%)] mt-5 bg-zinc-950/6 dark:bg-stone-100/6" />
      <div className="h-[66px] mt-9 -mx-gutter bg-zinc-950/4 dark:bg-stone-100/4" />
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] gap-x-[72px] gap-y-8 items-center py-14">
        <div className="justify-self-center aspect-[4/5] h-[min(62svh,560px)] bg-zinc-950/6 dark:bg-stone-100/6" />
        <div>
          <div className="h-3 w-48 bg-zinc-950/6 dark:bg-stone-100/6" />
          <div className="h-12 w-72 mt-5 bg-zinc-950/6 dark:bg-stone-100/6" />
          <div className="h-4 w-80 mt-5 bg-zinc-950/6 dark:bg-stone-100/6" />
        </div>
      </div>
    </div>
  );
}
