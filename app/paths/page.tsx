import type { Metadata } from "next";
import { collectionPage, social } from "@/lib/seo";
import { safeJsonLd } from "@/lib/json-ld";
import Link from "next/link";
import { getLearningPathBySlug, getLearningPaths } from "@/lib/content";
import PathStrip from "@/components/paths/PathStrip";
import YourPaths from "@/components/paths/YourPaths";
import { pathOutline } from "@/lib/paths";

const TITLE = "Guided Reading Paths Through Philosophy";
const DESCRIPTION =
  "Short guided routes through philosophy: follow thinkers who answered each other, from classical China and India to Islamic thought and the West.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/paths" },
  ...social(TITLE, DESCRIPTION, "/paths"),
};

export default async function PathsPage() {
  const list = await getLearningPaths();
  const paths = (await Promise.all(list.map((p) => getLearningPathBySlug(p.slug)))).filter((p) => p !== null);
  const jsonLd = collectionPage("/paths", "Learning Paths", DESCRIPTION, paths.map((p) => [p.title, `/paths/${p.slug}`]));

  return (
    <div className="min-h-page page-container pt-[clamp(32px,6vh,72px)] pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }} />
      <header className="mb-10">
        <div className="font-cinzel text-[11px] tracking-[0.26em] uppercase text-zinc-600 dark:text-stone-400">Nousophia · Paths</div>
        <h1 className="font-serif italic font-medium text-[clamp(52px,6vw,104px)] leading-[0.92] tracking-[-0.03em] text-zinc-950 dark:text-stone-100 mt-[18px] mb-5">
          Learning Paths
        </h1>
        <p className="m-0 font-serif text-[clamp(17px,1.35vw,21px)] leading-[1.55] text-zinc-700 dark:text-stone-300 max-w-[56ch]">
          Short journeys through thinkers who answered each other. Read them in order: each station takes a few minutes, and the last one shows where the argument ended up.
        </p>
      </header>

      {paths.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-28 md:py-36">
          <div className="font-cinzel text-3xl tracking-[.3em] text-stone-300 dark:text-stone-700 mb-6">
            ✦
          </div>
          <p className="font-cinzel text-[0.65rem] tracking-widest uppercase text-slate-500 dark:text-stone-400 mb-3">
            In the Making
          </p>
          <p className="font-serif italic text-lg text-slate-500 dark:text-stone-400 max-w-[42ch] leading-relaxed">
            New journeys are being carefully curated. In the meantime, the manuscript is yours to wander.
          </p>
          <div className="flex items-center gap-6 mt-8">
            <Link
              href="/schools"
              className="font-cinzel text-[0.7rem] tracking-widest uppercase text-stone-400 dark:text-stone-500 transition-colors duration-150 hover:text-zinc-700 dark:hover:text-zinc-300"
            >
              Explore Schools
            </Link>
            <span className="text-stone-300 dark:text-stone-700">·</span>
            <Link
              href="/philosophers"
              className="font-cinzel text-[0.7rem] tracking-widest uppercase text-stone-400 dark:text-stone-500 transition-colors duration-150 hover:text-zinc-700 dark:hover:text-zinc-300"
            >
              Browse Thinkers
            </Link>
          </div>
        </div>
      ) : (
        <>
          <YourPaths paths={paths.map(pathOutline)} />
          <div className="grid gap-[22px]">
            {paths.map((path) => (
              <PathStrip key={path._id} path={path} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
