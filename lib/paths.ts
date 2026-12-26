import type { LearningPathFull, LearningPathStep } from "@/lib/types";

/** A path the reader has begun, with the stations marked as read, counted from 0. */
export type StartedPath = { slug: string; read: number[] };

/** Who or what a station is about; a reading goes by its own title. */
export const stationName = (st: LearningPathStep) => st.philosopher?.name ?? st.school?.title ?? st.title;

/** The station to go on with: the first unread one after the furthest read, or one skipped earlier. Null when all are read. */
export function nextStation(read: Iterable<number>, total: number): number | null {
  const done = new Set(read);
  const unread = Array.from({ length: total }, (_, i) => i).filter((i) => !done.has(i));
  const furthest = Math.max(-1, ...done);
  return unread.find((i) => i > furthest) ?? unread[0] ?? null;
}

export const stationHref = (slug: string, station: number) => `/paths/${slug}#station-${station + 1}`;

/** What a path's progress is drawn from: its stations in order, each with a face where a thinker has one. */
export type PathOutline = { slug: string; title: string; stations: { name: string; avatarUrl: string }[] };

export const pathOutline = (p: LearningPathFull): PathOutline => ({
  slug: p.slug,
  title: p.title,
  stations: p.steps.map((st) => ({ name: stationName(st), avatarUrl: st.philosopher?.avatarUrl ?? "" })),
});
