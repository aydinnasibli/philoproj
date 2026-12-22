import type { LibraryBook, LineageNode } from "@/lib/types";
import { shortName } from "@/lib/thinker-names";

/* What to read after a thinker's book: books by the people they taught, learned from, shaped or were shaped by,
 * and their own others. Every suggestion carries the link it comes from as its reason. */

export type Suggestion = Pick<LibraryBook, "slug" | "title" | "author" | "wordCount" | "thinker"> & { reason: string };

const RANK = { strong: 0, medium: 1, weak: 2 } as const;
/** Enough that some are left once the ones already read are taken out. */
const KEEP = 8;
const PER_THINKER = 2;
/** About ten hours: longer books wait behind shorter ones by someone as close. */
const LONG = 250 * 60 * 10;

export function suggestAfter(nodes: LineageNode[], books: LibraryBook[], slug: string): Suggestion[] {
  const author = nodes.find((n) => n.slug === slug);
  if (!author) return [];
  const byId = new Map(nodes.map((n) => [n._id, n]));
  const me = shortName(author);

  const people = new Map<string, { rank: number; reason: string }>();
  const add = (id: string, strength: keyof typeof RANK, reason: (name: string) => string) => {
    const n = byId.get(id);
    if (!n || people.has(n.slug)) return;
    people.set(n.slug, { rank: RANK[strength], reason: reason(shortName(n)) });
  };
  for (const l of author.students) add(l.id, l.strength, (n) => `${n} was ${me}’s student`);
  for (const l of author.mentors) add(l.id, l.strength, (n) => `${n} taught ${me}`);
  for (const n of nodes) {
    const l = n.influences.find((i) => i.id === author._id);
    if (l) add(n._id, l.strength, (name) => (l.nature === "critic" ? `${name} argued against ${me}` : l.nature === "disputed" ? `${me} may have influenced ${name}` : `${name} drew on ${me}`));
  }
  for (const l of author.influences) add(l.id, l.strength, (n) => (l.nature === "critic" ? `${me} argued against ${n}` : l.nature === "disputed" ? `${me} may have drawn on ${n}` : `${me} drew on ${n}`));

  // The shortest first: the easiest way in to someone new.
  const by = (s: string) =>
    books
      .filter((b) => b.thinker.slug === s)
      .sort((a, b) => a.wordCount - b.wordCount)
      .slice(0, PER_THINKER);
  const pick = (b: LibraryBook, reason: string): Suggestion => ({ slug: b.slug, title: b.title, author: b.author, wordCount: b.wordCount, thinker: b.thinker, reason });

  const linked = [...people].flatMap(([s, p]) => by(s).map((b) => ({ b, reason: p.reason, rank: p.rank + (b.wordCount > LONG ? 1 : 0) })))
    .sort((a, b) => a.rank - b.rank || a.b.wordCount - b.b.wordCount)
    .map(({ b, reason }) => pick(b, reason));
  // Not "also by": some books on a thinker's shelf are about them, by someone who knew them.
  const own = books.filter((b) => b.thinker.slug === slug).sort((a, b) => a.wordCount - b.wordCount).slice(0, 4).map((b) => pick(b, `Also on ${me}’s shelf`));
  return [...linked.slice(0, 1), ...own.slice(0, 2), ...linked.slice(1), ...own.slice(2)].slice(0, KEEP);
}
