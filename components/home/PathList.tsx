"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { lastName } from "@/lib/thinker-names";
import { muted, panel } from "./parts";
import Thumb from "@/components/layout/Thumb";

export type HomePath = {
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  stepCount: number;
  faces: { slug: string; name: string; avatarUrl: string }[];
};

const initial = (name: string) => name.replace(/^The\s+/, "").trim().charAt(0).toUpperCase();

/* The guided paths. Each card shows its thinkers as a chain in the order you read them; when a card comes
 * into view the line runs out from the first and the faces arrive along it. */
export default function PathList({ paths }: { paths: HomePath[] }) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const el = list.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let alive = true;
    let kill: (() => void) | null = null;
    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(([{ gsap }, { ScrollTrigger }]) => {
      if (!alive) return;
      gsap.registerPlugin(ScrollTrigger);
      const ctx = gsap.context(() => {
        el.querySelectorAll<HTMLElement>("[data-chain]").forEach((chain) => {
          const steps = chain.querySelectorAll("[data-step]");
          gsap
            .timeline({ scrollTrigger: { trigger: chain, start: "top 88%", once: true } })
            .from(chain.querySelector("[data-wire]"), { scaleX: 0, duration: 0.9, ease: "power2.inOut" })
            .from(steps, { opacity: 0, y: 8, duration: 0.35, ease: "expo.out", stagger: 0.9 / Math.max(1, steps.length) }, 0.05);
        });
      }, el);
      kill = () => ctx.revert();
    });
    return () => {
      alive = false;
      kill?.();
    };
  }, []);

  return (
    <ul ref={list} className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
      {paths.map((p) => (
        <li key={p.slug} className="min-w-0">
          <Link
            href={`/paths/${p.slug}`}
            className={`${panel} group flex h-full flex-col p-[clamp(1.25rem,2vw,1.75rem)] no-underline transition-[box-shadow,border-color,background-color] duration-300 ease-[cubic-bezier(.22,1,.36,1)] hover:border-zinc-950/12 hover:bg-stone-50 hover:shadow-[0_8px_28px_rgba(17,21,26,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:hover:border-stone-100/14 dark:hover:bg-stone-900 dark:focus-visible:outline-stone-300`}
          >
            <div data-chain aria-hidden="true" className="@container relative mb-[22px] flex items-start justify-between">
              <span data-wire className="absolute top-[24px] right-5 left-5 h-px origin-left bg-zinc-900/50 @max-[340px]:top-[21px] dark:bg-stone-300/50" />
              {p.faces.map((f) => (
                <span key={f.slug} data-step className="relative flex w-14 flex-col items-center gap-1.5 @max-[340px]:w-auto @max-[510px]:nth-[n+8]:hidden">
                  <span className="relative block h-[50px] w-10 overflow-hidden rounded-[2px] bg-zinc-800 shadow-[0_0_0_3px_#fafaf9,0_0_0_4px_rgba(9,9,11,0.12)] @max-[340px]:h-[42px] @max-[340px]:w-[34px] dark:shadow-[0_0_0_3px_#1c1917,0_0_0_4px_rgba(250,250,249,0.14)]">
                    {f.avatarUrl ? (
                      <Thumb src={f.avatarUrl} alt="" px={40} className={`object-cover object-[50%_20%] ${muted}`} />
                    ) : (
                      <span className="grid size-full place-items-center bg-[#f1efea] font-serif text-xl italic text-zinc-700 dark:bg-stone-800 dark:text-stone-300">
                        {initial(f.name)}
                      </span>
                    )}
                  </span>
                  <small className="whitespace-nowrap text-center font-sans text-[11px] leading-[1.2] text-slate-500 @max-[340px]:hidden dark:text-stone-400">
                    {lastName(f)}
                  </small>
                </span>
              ))}
            </div>
            <h3 className="m-0 font-serif text-[clamp(1.4rem,1.9vw,1.75rem)] font-medium italic leading-[1.12] tracking-[-0.01em] text-zinc-950 dark:text-stone-100">
              {p.title}
            </h3>
            <p className="mt-2.5 mb-0 max-w-[58ch] font-serif text-[17px] leading-[1.55] text-zinc-700 dark:text-stone-300">{p.description}</p>
            <span className="mt-auto pt-5 font-sans text-[10.5px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-stone-400">
              {p.stepCount} steps · about {p.estimatedMinutes} min
              <span className="sr-only">, with {p.faces.map((f) => f.name).join(", ")}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
