"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BookOpen } from "lucide-react";
import SaveBook from "./SaveBook";
import { bookProgress, readPlace, subscribePlace } from "./reading-place";

/**
 * On a book's page: "Start reading", or, once the reader has been here before, "Continue reading" back
 * to their place, how far through the book they are, and a quieter way to start over.
 */
export default function ContinueReading({
  thinker,
  text,
  startHref,
  chapterWords,
  startPosition,
}: {
  thinker: string;
  text: string;
  startHref: string;
  chapterWords: number[];
  startPosition: number;
}) {
  // Compared as a string so the snapshot stays stable between renders.
  const raw = useSyncExternalStore(
    subscribePlace,
    () => JSON.stringify(readPlace(thinker, text)),
    () => "null",
  );
  const place = JSON.parse(raw) as ReturnType<typeof readPlace>;
  const valid = place && place.position >= 1 && place.position <= chapterWords.length;

  if (!valid) {
    return (
      <div className="rd-acts">
        <Link className="btn primary" href={startHref}>
          <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
          Start reading
        </Link>
        <SaveBook thinker={thinker} text={text} />
      </div>
    );
  }
  const whole = Math.round(bookProgress(place, chapterWords, startPosition) * 100);
  return (
    <>
      <div className="rd-acts">
        <Link className="btn primary" href={`/philosophers/${thinker}/read/${text}/${place.position}#continue`}>
          <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
          Continue reading
        </Link>
        <SaveBook thinker={thinker} text={text} />
        <Link className="rd-tl" href={startHref}>
          Start from the beginning
        </Link>
      </div>
      <p className="rd-place">
        You stopped in <b>{place.title}</b>
        {place.progress > 0.02 && place.progress < 0.98 ? `, ${Math.round(place.progress * 100)}% through it` : ""}. {whole}% of the book read.
      </p>
    </>
  );
}
