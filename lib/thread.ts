import type { Circa } from "@/db/schema";
import type { LineageNode } from "@/lib/types";
import { shortName } from "@/lib/thinker-names";

export type ThreadStep = { to: number; taught: boolean };

export type ThreadThinker = {
  slug: string;
  name: string;
  avatarUrl: string;
  birthYear: number;
  deathYear: number;
  circa: Circa;
  /** Who picks the thread up from here, in order of birth. Indexes, so the page carries each thinker once. */
  next: ThreadStep[];
};

const CHOICES = 3;
const OPENING = ["socrates", "plato", "aristotle"];

/** Every thinker with the few heirs offered after them, and the thread the home page opens with. */
export function buildThread(nodes: LineageNode[]): { thinkers: ThreadThinker[]; opening: number[] } {
  const at = new Map(nodes.map((n, i) => [n._id, i]));
  const heirs = nodes.map(() => new Map<number, boolean>());
  const link = (from: number | undefined, to: number | undefined, taught: boolean) => {
    // Only forward in time: a thread can then never loop back on itself.
    if (from === undefined || to === undefined || !nodes[from].birthYear || nodes[to].birthYear <= nodes[from].birthYear) return;
    heirs[from].set(to, taught || (heirs[from].get(to) ?? false));
  };
  nodes.forEach((n, i) => {
    for (const s of n.students) link(i, at.get(s.id), true);
    for (const l of n.influences) link(at.get(l.id), i, false);
  });

  const thinkers = nodes.map((n, i) => ({
    slug: n.slug,
    name: shortName(n),
    avatarUrl: n.avatarUrl,
    birthYear: n.birthYear,
    deathYear: n.deathYear,
    circa: n.circa,
    next: [...heirs[i]]
      .sort(([a], [b]) => Number(!!nodes[b].avatarUrl) - Number(!!nodes[a].avatarUrl) || heirs[b].size - heirs[a].size)
      .slice(0, CHOICES)
      .sort(([a], [b]) => nodes[a].birthYear - nodes[b].birthYear)
      .map(([to, taught]) => ({ to, taught })),
  }));

  const opening = OPENING.flatMap((slug) => {
    const i = nodes.findIndex((n) => n.slug === slug);
    return i < 0 ? [] : [i];
  });
  const linked = opening.length === OPENING.length && opening.every((i, k) => k === 0 || heirs[opening[k - 1]].has(i));
  if (linked) return { thinkers, opening };
  // Edited content may break the opening chain: start from whoever leads furthest instead.
  const start = heirs.reduce((best, h, i) => (h.size > heirs[best].size ? i : best), 0);
  return { thinkers, opening: nodes.length ? [start] : [] };
}
