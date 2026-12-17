import Link from "next/link";
import { Face, panel, smallCaps, solidButton } from "./parts";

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

  const field =
    "w-full rounded-[3px] border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-950 text-zinc-950 dark:text-stone-100 outline-0 transition-[border-color,box-shadow] duration-200 focus:border-zinc-600 dark:focus:border-stone-400 focus:shadow-[0_0_0_3px_rgba(9,9,11,0.06)]";

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <form action="/dialogue" method="get" className={`${panel} flex flex-col gap-5 p-[clamp(1.25rem,2.4vw,2.5rem)]`}>
        <label className="flex flex-col gap-2">
          <span className={smallCaps}>Thinker</span>
          <select name="with" defaultValue={defaultSlug} className={`${field} h-[52px] px-3 font-serif text-[18px] dark:[color-scheme:dark]`}>
            {thinkers.map((t) => (
              <option key={t.slug} value={t.slug}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-col gap-2">
          <label htmlFor="home-ask-q" className={smallCaps}>
            Your question
          </label>
          <div className="flex gap-2">
            <input
              id="home-ask-q"
              name="q"
              type="text"
              required
              maxLength={500}
              placeholder="What is a good life?"
              className={`${field} min-w-0 flex-1 h-[56px] px-4 font-serif text-[clamp(18px,1.4vw,21px)] placeholder:italic placeholder:text-stone-500`}
            />
            <button type="submit" className={`${solidButton} cursor-pointer border-0 h-[56px]`}>
              Ask
            </button>
          </div>
        </div>
        <p className="m-0 font-sans text-[13px] text-slate-500 dark:text-stone-400">
          Opens the Dialogue page with your question ready to send.
        </p>
      </form>

      {starters.length > 0 && (
        <div className={`${panel} p-[clamp(1.25rem,2.4vw,2.5rem)]`}>
          <p className={`m-0 ${smallCaps}`}>Or try one of these</p>
          <ul className="mt-4 mb-0 p-0 list-none flex flex-col gap-2 items-start">
            {starters.map((s) => (
              <li key={s.slug} className="max-w-full">
                <Link
                  href={`/dialogue?with=${encodeURIComponent(s.slug)}&q=${encodeURIComponent(s.q)}`}
                  className="group inline-flex max-w-full items-center gap-3 min-h-[52px] py-1.5 pl-1.5 pr-4 rounded-full border border-zinc-950/12 dark:border-stone-100/14 bg-stone-50 dark:bg-stone-900 transition-[border-color,background-color] duration-200 hover:border-zinc-950/28 dark:hover:border-stone-100/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300"
                >
                  <Face name={s.t.name} avatarUrl={s.t.avatarUrl} px={38} />
                  <span className="min-w-0">
                    <span className="block font-serif text-[17px] leading-[1.3] text-zinc-900 dark:text-stone-200">{s.q}</span>
                    <span className="block font-serif italic text-[14px] leading-[1.3] text-slate-500 dark:text-stone-400">{s.t.name}</span>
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
