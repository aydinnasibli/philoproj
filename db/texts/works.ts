import type { ImportantWork, PrimarySource } from "../schema";

/* Helpers for a thinker's works list, shared by the seed, the text import and the one-time move of
 * "primary sources" into works. */

/** "The Republic", "Republic" and "The Republic (vol. 1)" are the same work. */
export function sameWork(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/\(.*?\)/g, " ")
      .replace(/[^a-z ]/g, " ")
      .split(/\s+/)
      .filter((w) => w && !["the", "a", "an", "of", "on"].includes(w));
  const x = norm(a);
  const y = norm(b);
  if (!x.length || !y.length) return false;
  if (x.join(" ") === y.join(" ")) return true;
  const shared = x.filter((w) => y.includes(w)).length;
  return shared / Math.max(x.length, y.length) >= 0.6;
}

/**
 * Folds the old "Read the original" sources into the works they belong to: a source's link and
 * excerpt go onto the matching work, or it becomes a work of its own (Socrates' Apology).
 */
export function mergeSources(works: ImportantWork[], sources: PrimarySource[]): ImportantWork[] {
  const out = works.map((w) => ({ ...w }));
  for (const s of sources) {
    const work = out.find((w) => sameWork(w.title, s.title));
    if (work) {
      work.url ||= s.url;
      work.excerpt ||= s.excerpt;
      if (!work.synopsis) work.synopsis = s.description;
    } else {
      out.push({ title: s.title, year: 0, synopsis: s.description, excerpt: s.excerpt, url: s.url });
    }
  }
  return out;
}
