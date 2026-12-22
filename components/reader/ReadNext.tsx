"use client";

import Link from "next/link";
import Thumb from "@/components/layout/Thumb";
import { readingTime } from "@/lib/reading-time";
import type { Suggestion } from "@/lib/suggest";
import { bookId, fresh, useReadingSnapshot } from "./use-reading";

/** At the end of a book: what to read after it, and why. */
export default function ReadNext({ title, suggestions }: { title: string; suggestions: Suggestion[] }) {
  const snap = useReadingSnapshot();
  const list = snap ? fresh(suggestions, 3) : [];
  if (list.length === 0) return null;
  return (
    <section className="rdr-after" aria-labelledby="h-after">
      <h2 id="h-after">Because you read {title}</h2>
      <ul>
        {list.map((s) => (
          <li key={bookId(s)}>
            <Link href={`/philosophers/${s.thinker.slug}/read/${s.slug}`}>
              <span className="pic">{s.thinker.avatarUrl && <Thumb src={s.thinker.avatarUrl} alt="" px={48} className="object-cover object-[50%_18%]" />}</span>
              <span className="tx">
                <b>{s.title}</b>
                <span>{s.reason}</span>
                <small>
                  {s.thinker.name} · {readingTime(s.wordCount)}
                </small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
