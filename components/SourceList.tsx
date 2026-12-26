import type { PageSource } from "@/lib/types";

/** What a page's claims rest on: the claim, then the work it was checked against. */
export default function SourceList({ sources }: { sources: PageSource[] }) {
  return (
    <ul className="list-none m-0 p-0 max-w-[46em] font-sans text-[14px] leading-normal">
      {sources.map((s) => (
        <li key={`${s.supports} ${s.citation}`} className="py-3.5 first:pt-0 border-t first:border-t-0 border-zinc-950/14 dark:border-stone-100/18">
          <span className="block text-zinc-600 dark:text-stone-400">{s.supports}</span>
          {s.url ? (
            <a
              href={s.url}
              target="_blank"
              rel="noopener"
              className="inline-block py-3 -mb-2 text-zinc-950 dark:text-stone-100 underline underline-offset-[3px] decoration-zinc-950/30 dark:decoration-stone-100/30 hover:decoration-current rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
            >
              {s.citation}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            <cite className="not-italic text-zinc-950 dark:text-stone-100">{s.citation}</cite>
          )}
        </li>
      ))}
    </ul>
  );
}
