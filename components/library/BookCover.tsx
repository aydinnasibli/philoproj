import Image from "next/image";
import { muted } from "@/components/home/parts";

const initial = (name: string) => name.trim().charAt(0).toUpperCase();

/** A book's cover: the author's portrait with a paper label carrying the title and the author. */
export default function BookCover({
  title,
  author,
  thinker,
  sizes,
  lift = true,
  className = "",
}: {
  title: string;
  /** Named on the label; the portrait is the thinker the book is kept under. */
  author: string;
  thinker: { name: string; avatarUrl: string };
  sizes: string;
  /** Rise on hover of the nearest `group` (a link around the cover). */
  lift?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`relative aspect-[3/4] overflow-hidden rounded-[3px] border border-zinc-950/7 dark:border-stone-100/8 bg-zinc-900 shadow-[0_2px_12px_rgba(17,21,26,0.04)] ${
        lift
          ? "transition-[translate,box-shadow] duration-300 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-translate-y-1 group-hover:shadow-[0_18px_40px_-14px_rgba(9,9,11,.22),0_2px_6px_rgba(9,9,11,.04)]"
          : ""
      } ${className}`}
    >
      {thinker.avatarUrl ? (
        <Image
          src={thinker.avatarUrl}
          alt=""
          fill
          sizes={sizes}
          className={`object-cover object-[50%_18%] ${muted} ${lift ? "transition-[filter] duration-500 group-hover:saturate-[.75]" : ""}`}
        />
      ) : (
        <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-serif italic text-7xl text-stone-50/85 bg-[radial-gradient(ellipse_at_50%_38%,#303034_0%,#1c1c1f_72%)]">
          {initial(thinker.name)}
        </span>
      )}
      <div className="absolute inset-x-[7%] bottom-[6%] rounded-[2px] bg-stone-50 dark:bg-stone-900 px-[clamp(0.6rem,1vw,0.9rem)] py-[clamp(0.6rem,1vw,0.85rem)]">
        <p className="m-0 font-serif italic font-medium text-[clamp(0.98rem,1.25vw,1.2rem)] leading-[1.12] text-zinc-950 dark:text-stone-100 [text-wrap:balance]">{title}</p>
        <p className="mt-1.5 mb-0 font-cinzel text-[0.62rem] tracking-[0.14em] uppercase text-slate-500 dark:text-stone-400 truncate">{author}</p>
      </div>
    </div>
  );
}
