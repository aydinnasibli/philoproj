import Link from "next/link";
import { Face, solidButton } from "./parts";

export type AskThinker = { slug: string; name: string; avatarUrl: string };

/** Questions to start from: a thinker, and something they had a lot to say about. */
const STARTERS: { slug: string; q: string }[] = [
  { slug: "epictetus", q: "How do I stop worrying about what I can't control?" },
  { slug: "kant", q: "Is it ever right to lie?" },
  { slug: "de-beauvoir", q: "What does it mean to be free?" },
  { slug: "hume", q: "How can I know the sun will rise tomorrow?" },
];

/* A question for any thinker. A plain form: it opens the dialogue page with the thinker and the
 * question filled in (/dialogue?with=…&q=…), which asks the reader to sign in if they haven't. */
export default function AskForm({ thinkers, defaultSlug }: { thinkers: AskThinker[]; defaultSlug: string }) {
  const bySlug = new Map(thinkers.map((t) => [t.slug, t]));
  const starters = STARTERS.flatMap((s) => {
    const t = bySlug.get(s.slug);
    return t ? [{ ...s, t }] : [];
  });

  return (
    <div className="grid gap-[clamp(2.5rem,5vw,5rem)] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <form action="/dialogue" method="get" className="self-start flex w-full max-w-[40rem] flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="font-sans text-xs text-zinc-500 dark:text-stone-400">Thinker</span>
          <select
            name="with"
            defaultValue={defaultSlug}
            className="h-[52px] w-full rounded-[2px] border border-zinc-950/20 dark:border-stone-100/20 bg-transparent px-3 font-serif text-[1.1rem] text-zinc-950 dark:text-stone-100 dark:[color-scheme:dark] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
          >
            {thinkers.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-2">
          <span className="font-sans text-xs text-zinc-500 dark:text-stone-400">Your question</span>
          <input
            name="q"
            type="text"
            required
            maxLength={500}
            placeholder="What is a good life?"
            className="h-[60px] w-full rounded-[2px] border border-zinc-950/20 dark:border-stone-100/20 bg-transparent px-4 font-serif italic text-[1.35rem] text-zinc-950 dark:text-stone-100 placeholder:text-zinc-400 dark:placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
          />
        </label>
        <button type="submit" className={`${solidButton} self-start min-w-[8rem] cursor-pointer border-0`}>
          Ask
        </button>
      </form>

      {starters.length > 0 && (
        <div>
          <p className="m-0 font-sans text-xs text-zinc-500 dark:text-stone-400">Or start with one of these</p>
          <ul className="mt-3 mb-0 p-0 list-none">
            {starters.map((s) => (
              <li key={s.slug} className="border-b border-zinc-950/10 dark:border-stone-100/10 last:border-b-0">
                <Link
                  href={`/dialogue?with=${encodeURIComponent(s.slug)}&q=${encodeURIComponent(s.q)}`}
                  className="group flex items-center gap-4 py-3.5 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-950 dark:focus-visible:outline-stone-100"
                >
                  <Face name={s.t.name} avatarUrl={s.t.avatarUrl} px={44} />
                  <span className="min-w-0">
                    <span className="block font-serif italic text-[1.15rem] leading-[1.3] text-zinc-950 dark:text-stone-100 underline decoration-transparent underline-offset-4 decoration-1 transition-[text-decoration-color] duration-200 group-hover:decoration-current">
                      {s.q}
                    </span>
                    <span className="block mt-0.5 font-sans text-xs text-zinc-500 dark:text-stone-400">Ask {s.t.name}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
