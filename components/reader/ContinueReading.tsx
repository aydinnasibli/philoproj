"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BookOpen } from "lucide-react";
import { readPlace, subscribePlace } from "./reading-place";

/**
 * On a book's contents page: "Start reading", or, once the reader has been here before,
 * "Continue: Book III" back to their place (and a quieter way to start over).
 */
export default function ContinueReading({
  thinker,
  text,
  startHref,
  chapterCount,
}: {
  thinker: string;
  text: string;
  startHref: string;
  chapterCount: number;
}) {
  // Compared as a string so the snapshot stays stable between renders.
  const raw = useSyncExternalStore(
    subscribePlace,
    () => JSON.stringify(readPlace(thinker, text)),
    () => "null",
  );
  const place = JSON.parse(raw) as ReturnType<typeof readPlace>;
  const valid = place && place.position >= 1 && place.position <= chapterCount;

  if (!valid) {
    return (
      <Link className="btn primary" href={startHref}>
        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
        Start reading
      </Link>
    );
  }
  return (
    <>
      <Link className="btn primary" href={`/philosophers/${thinker}/read/${text}/${place.position}#continue`}>
        <BookOpen size={16} strokeWidth={1.6} aria-hidden="true" />
        Continue reading
      </Link>
      <span className="rd-place">
        You stopped in <b>{place.title}</b>
        {place.progress > 0.02 && place.progress < 0.98 ? `, ${Math.round(place.progress * 100)}% through` : ""}.{" "}
        <Link href={startHref}>Start from the beginning</Link>
      </span>
    </>
  );
}
