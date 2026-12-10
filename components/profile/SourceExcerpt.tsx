"use client";

import { useState } from "react";
import { useAuth } from "@clerk/nextjs";

/** A primary-source excerpt; signed-in readers can copy it (e.g. into a note). */
export default function SourceExcerpt({ excerpt, author }: { excerpt: string; author: string }) {
  const { isSignedIn } = useAuth();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(excerpt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard not available */ }
  };

  return (
    <figure className="m-0 mb-3.5 px-4 py-3 rounded-[3px] bg-zinc-950/3 dark:bg-stone-100/4">
      <blockquote className="m-0 font-serif italic text-[15.5px] leading-normal text-zinc-900 dark:text-stone-200">
        &ldquo;{excerpt}&rdquo;
      </blockquote>
      <figcaption className="flex items-center gap-2 mt-2 font-sans text-[11px] tracking-wider uppercase text-zinc-600 dark:text-stone-400">
        — {author}
        {isSignedIn && (
          <button
            onClick={copy}
            className="touch-target ml-auto cursor-pointer normal-case tracking-normal text-xs text-zinc-700 dark:text-stone-300 hover:text-zinc-950 dark:hover:text-stone-100"
          >
            {copied ? "Copied" : "Copy excerpt"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
