const bar = "bg-zinc-950/6 dark:bg-stone-100/6";

export default function Loading() {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] 2xl:grid-cols-2 min-h-page animate-pulse" aria-busy="true">
      <div className={`h-[58svh] lg:h-dvh ${bar}`} />
      <div className="px-gutter pt-10 lg:pt-28">
        <div className="mx-auto max-w-[46rem] 2xl:max-w-[52rem]">
          <div className={`h-20 w-3/4 ${bar}`} />
          <div className="grid gap-4 mt-12">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className={`h-5 ${bar}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
