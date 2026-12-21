import Link from "next/link";
import type { ReactNode } from "react";
import { eyebrow } from "@/components/home/parts";
import { CONTACT_EMAIL } from "@/lib/contact";

export function Mail() {
  return <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
}

/** The privacy policy and terms: one reading column in the site's serif, headed like the home page's sections. */
export default function LegalPage({
  kicker,
  title,
  updated,
  children,
}: {
  kicker: string;
  title: string;
  /** Shown as "Last updated …"; an ISO date so the page and <time> agree. */
  updated: string;
  children: ReactNode;
}) {
  const date = new Date(`${updated}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <article className="page-container py-[clamp(3rem,7vw,6rem)]">
      <div className="mx-auto max-w-measure">
        <p className={`m-0 ${eyebrow}`}>{kicker}</p>
        <h1 className="mt-4 mb-0 font-serif text-[clamp(2.3rem,5vw,3.75rem)] font-medium italic leading-[1.05] tracking-[-0.02em] text-zinc-950 dark:text-stone-100">
          {title}
        </h1>
        <p className="mt-4 mb-0 font-sans text-sm text-zinc-500 dark:text-stone-400">
          Last updated <time dateTime={updated}>{date}</time>
        </p>

        <div
          className="mt-10 font-serif text-[clamp(17px,1.25vw,19px)] leading-[1.65] text-zinc-800 dark:text-stone-300
            [&_h2]:mt-12 [&_h2]:mb-3 [&_h2]:font-serif [&_h2]:text-[clamp(1.45rem,2vw,1.8rem)] [&_h2]:font-medium [&_h2]:italic [&_h2]:leading-tight [&_h2]:text-zinc-950 dark:[&_h2]:text-stone-100
            [&_p]:my-4 [&_ul]:my-4 [&_ul]:pl-5 [&_ul]:list-disc [&_li]:my-2 [&_strong]:font-semibold [&_strong]:text-zinc-950 dark:[&_strong]:text-stone-100
            [&_a]:text-zinc-950 dark:[&_a]:text-stone-100 [&_a]:underline [&_a]:decoration-zinc-950/25 dark:[&_a]:decoration-stone-100/30 [&_a]:underline-offset-4 hover:[&_a]:decoration-current"
        >
          {children}
        </div>

        <p className="mt-14 mb-0 border-t border-zinc-950/10 pt-6 font-sans text-sm text-zinc-500 dark:border-stone-100/12 dark:text-stone-400">
          See also <Link href="/about" className="underline underline-offset-4">about Nousophia</Link>,{" "}
          <Link href="/contact" className="underline underline-offset-4">contact</Link>, the{" "}
          <Link href="/privacy" className="underline underline-offset-4">privacy policy</Link> and the{" "}
          <Link href="/terms" className="underline underline-offset-4">terms of use</Link>.
        </p>
      </div>
    </article>
  );
}
