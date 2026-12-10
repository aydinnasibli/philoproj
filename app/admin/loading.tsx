export default function AdminLoading() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 md:px-8" aria-busy="true">
      <div className="h-7 w-48 animate-pulse rounded-sm bg-zinc-200 motion-reduce:animate-none dark:bg-stone-800" />
      <div className="mt-6 h-64 animate-pulse rounded-sm bg-zinc-200 motion-reduce:animate-none dark:bg-stone-800" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
