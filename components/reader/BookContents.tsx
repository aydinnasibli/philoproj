"use client";

import Link from "@/components/layout/IntentLink";
import { useSyncExternalStore } from "react";
import type { ReaderChapterRef } from "@/lib/types";
import { readingTime } from "@/lib/reading-time";
import { readChapters, readPlace, subscribePlace } from "./reading-place";

/** Chapters in reading order, grouped by the part they sit in (consecutive runs of the same part). */
function groups(chapters: ReaderChapterRef[]): { part: string; chapters: ReaderChapterRef[] }[] {
  const out: { part: string; chapters: ReaderChapterRef[] }[] = [];
  for (const c of chapters) {
    const last = out.at(-1);
    if (last && last.part === c.part) last.chapters.push(c);
    else out.push({ part: c.part, chapters: [c] });
  }
  return out;
}

/**
 * A book's contents, each chapter marked as read, as where the reader is, or not yet read (kept in this
 * browser). The author's text leads; a translator's introduction is folded away at the end.
 */
export default function BookContents({
  thinker,
  text,
  chapters,
  startPosition,
  current = 0,
}: {
  thinker: string;
  text: string;
  chapters: ReaderChapterRef[];
  startPosition: number;
  /** The chapter open in the reader, if any. */
  current?: number;
}) {
  const raw = useSyncExternalStore(
    subscribePlace,
    () => JSON.stringify([readPlace(thinker, text)?.position ?? 0, readChapters(thinker, text)]),
    () => "[0,[]]",
  );
  const [placeAt, read] = JSON.parse(raw) as [number, number[]];
  const here = current || placeAt;
  const base = `/philosophers/${thinker}/read/${text}`;

  const row = (c: ReaderChapterRef) => {
    const state = c.position === here ? "now" : read.includes(c.position) ? "read" : "none";
    return (
      <li key={c.position}>
        <Link href={`${base}/${c.position}`} aria-current={c.position === current ? "page" : undefined} className={c.position === current ? "cur" : undefined}>
          <span className={`st ${state}`} aria-hidden="true" />
          <span className="t">
            {c.title}
            {state !== "none" && <span className="sr-only">{state === "read" ? " (read)" : " (where you are)"}</span>}
          </span>
          <span className="m">{readingTime(c.wordCount)}</span>
        </Link>
      </li>
    );
  };
  const front = chapters.filter((c) => c.position < startPosition);
  const own = chapters.filter((c) => c.position >= startPosition);
  const frontWords = front.reduce((n, c) => n + c.wordCount, 0);

  return (
    <div className="rd-toc">
      {groups(own).map((g, i) => (
        <div key={i} className="rd-group">
          {g.part && <h3>{g.part}</h3>}
          <ol>{g.chapters.map(row)}</ol>
        </div>
      ))}
      {front.length > 0 && (
        <details className="rd-group rd-front" open={current > 0 && current < startPosition}>
          <summary>
            <span className="t">
              Translator’s or editor’s introduction
              <small>
                {front.length} {front.length === 1 ? "chapter" : "chapters"} · about {readingTime(frontWords)} · comes before the text
              </small>
            </span>
          </summary>
          <ol>{front.map(row)}</ol>
        </details>
      )}
    </div>
  );
}
