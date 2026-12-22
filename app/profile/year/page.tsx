import type { Metadata } from "next";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import SignInButton from "@/components/auth/SignInButton";
import ShareYear from "@/components/account/ShareYear";
import { eyebrow, Face, solidButton, textLink } from "@/components/home/parts";
import BookCover from "@/components/library/BookCover";
import { getYear } from "@/lib/year";

export const metadata: Metadata = {
  title: "Your Year in Philosophy",
  description: "The books, eras and thinkers of your year on Nousophia.",
  robots: { index: false, follow: false },
};

const h1 = "mt-4 mb-0 font-serif text-[clamp(2.6rem,5.5vw,5.5rem)] font-medium italic leading-[0.98] tracking-[-0.025em] text-zinc-950 dark:text-stone-100 [text-wrap:balance]";
const h2 = "m-0 font-serif text-[clamp(1.6rem,2.3vw,2.2rem)] font-medium italic leading-tight text-zinc-950 dark:text-stone-100";
const lede = "mt-5 mb-0 max-w-[56ch] font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300";
const part = "mt-[clamp(2.75rem,5vw,4.5rem)] border-t border-zinc-950/10 pt-8 dark:border-stone-100/12";

export default async function YearPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const [{ userId }, params] = await Promise.all([auth(), searchParams]);
  if (!userId) {
    return (
      <div className="page-container py-[clamp(3rem,7vw,6rem)]">
        <p className={`m-0 ${eyebrow}`}>Your year</p>
        <h1 className={h1}>Your year in philosophy</h1>
        <p className={lede}>Sign in to look back on the books you finished, the eras you travelled through and the thinker you kept coming back to.</p>
        <SignInButton className={`${solidButton} mt-8 cursor-pointer border-0`}>Sign in</SignInButton>
      </div>
    );
  }

  const y = await getYear(userId, Number(params.year) || undefined);
  const others = y.years.filter((v) => v !== y.year);
  const empty = y.thinkers === 0 && y.booksOpened === 0 && y.notes === 0;
  const figures = [
    { n: y.thinkers, one: "thinker met", many: "thinkers met" },
    { n: y.booksOpened, one: "book opened", many: "books opened" },
    { n: y.passages, one: "passage marked", many: "passages marked" },
    { n: y.notes, one: "note written", many: "notes written" },
    { n: y.paths, one: "path completed", many: "paths completed" },
  ].filter((f) => f.n > 0);

  return (
    <div className="page-container py-[clamp(3rem,7vw,6rem)]">
      <p className={`m-0 ${eyebrow}`}>
        <Link href="/profile" className="no-underline hover:underline underline-offset-4">Profile</Link> · {y.year}
      </p>
      <h1 className={h1}>Your year in philosophy</h1>

      {empty ? (
        <>
          <p className={lede}>Nothing from {y.year} yet. Open a thinker or start a book while signed in, and your year begins to fill in here.</p>
          <Link href="/library" className={`${solidButton} mt-8`}>Open the Library</Link>
        </>
      ) : (
        <>
          <dl className="m-0 mt-[clamp(2rem,4vw,3.5rem)] flex flex-wrap gap-x-[clamp(2rem,5vw,5rem)] gap-y-6">
            {figures.map((f) => (
              <div key={f.many} className="flex flex-col-reverse">
                <dt className="mt-2 font-sans text-[13.5px] text-zinc-600 dark:text-stone-400">{f.n === 1 ? f.one : f.many}</dt>
                <dd className="m-0 font-serif text-[clamp(2.6rem,4.5vw,4.25rem)] leading-none text-zinc-950 dark:text-stone-100">{f.n}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-x-[clamp(2.5rem,6vw,7rem)] lg:grid-cols-2">
            {y.companion && (
              <section aria-labelledby="companion" className={part}>
                <h2 id="companion" className={h2}>The thinker you kept coming back to</h2>
                <Link href={`/philosophers/${y.companion.slug}`} className="group mt-6 flex items-center gap-5 rounded-[2px] no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300">
                  <Face name={y.companion.name} avatarUrl={y.companion.avatarUrl} px={104} />
                  <span className="min-w-0">
                    <span className="block font-serif text-[clamp(1.7rem,2.6vw,2.4rem)] italic leading-tight text-zinc-950 underline decoration-transparent underline-offset-4 group-hover:decoration-current dark:text-stone-100">{y.companion.name}</span>
                    <span className="mt-1 block font-sans text-[14px] text-zinc-600 first-letter:uppercase dark:text-stone-400">{y.companion.why}</span>
                  </span>
                </Link>
              </section>
            )}
            {y.eras.length > 0 && (
              <section aria-labelledby="eras" className={part}>
                <h2 id="eras" className={h2}>{y.eras.length === 1 ? "The era you visited" : `The ${y.eras.length} eras you travelled through`}</h2>
                <ul className="m-0 mt-5 list-none p-0">
                  {y.eras.map((e) => (
                    <li key={e.title} className="flex items-baseline justify-between gap-4 border-b border-zinc-950/7 py-2.5 last:border-b-0 dark:border-stone-100/8">
                      <span className="font-serif text-[1.2rem] text-zinc-950 dark:text-stone-100">{e.title}</span>
                      <span className="whitespace-nowrap font-sans text-[13px] text-zinc-600 dark:text-stone-400">{e.thinkers} {e.thinkers === 1 ? "thinker" : "thinkers"}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {y.finished.length > 0 && (
            <section aria-labelledby="finished" className={part}>
              <h2 id="finished" className={h2}>{y.finished.length === 1 ? "The book you finished" : `The ${y.finished.length} books you finished`}</h2>
              <ul className="m-0 mt-6 grid list-none grid-cols-2 gap-x-[clamp(1rem,2vw,1.75rem)] gap-y-9 p-0 sm:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
                {y.finished.map((b) => (
                  <li key={`${b.thinker.slug}/${b.slug}`} className="min-w-0 max-w-[230px]">
                    <Link href={`/philosophers/${b.thinker.slug}/read/${b.slug}`} className="group block rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-stone-300">
                      <BookCover title={b.title} author={b.author} thinker={b.thinker} sizes="(min-width: 640px) 230px, 45vw" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {y.thinkers > 0 && <div className={part}><ShareYear year={y.year} /></div>}
        </>
      )}

      {others.length > 0 && (
        <nav aria-label="Other years" className="mt-8 flex flex-wrap gap-x-6">
          {others.map((v) => (
            <Link key={v} href={`/profile/year?year=${v}`} className={textLink}>{v}</Link>
          ))}
        </nav>
      )}
    </div>
  );
}
