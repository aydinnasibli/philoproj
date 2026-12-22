import type { ThinkerIndexItem } from "@/lib/types";
import { headingId, textBlocks } from "@/lib/long-text";

/* A school's guide laid out as a book: the text cut into sections with the thinkers it names turned into links,
 * and a plate (a portrait or one of the school's ideas) chosen for each section. */

export type TextRun = { text: string; slug?: string };
export type BookSection = { id: string; title: string; paragraphs: TextRun[][] };
export type Plate = { kind: "thinker"; thinker: ThinkerIndexItem } | { kind: "idea"; text: string };

/** Straight quotes from the content files as typographic ones. */
const curly = (s: string) =>
  s
    .replace(/(^|[\s([—])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s([—“])'/g, "$1‘")
    .replace(/'/g, "’");

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** "Zeno of Citium" → "Zeno", "Immanuel Kant" → "Kant". */
const shortName = (name: string) => (name.includes(" of ") ? name.split(" of ")[0] : (name.split(" ").pop() ?? name));

/** Short names that in another school's guide usually mean a city or someone else ("a lecture at Berkeley"). */
const AMBIGUOUS = new Set(["Berlin", "Berkeley", "Diogenes", "Gautama"]);

type NamePattern = { slug: string; re: RegExp };

// Diogenes Laërtius is cited all over the ancient schools and is not Diogenes the Cynic.
const wholeName = (name: string) => new RegExp(`(?<![\\p{L}-])${escapeRe(name)}(?![\\p{L}-])(?! La[eë]rt)`, "u");

/** The names to look for: full names first, then the short names of members, then other unmistakable short names. */
function namePatterns(thinkers: ThinkerIndexItem[], members: Set<string>): NamePattern[] {
  const count = new Map<string, number>();
  for (const t of thinkers) count.set(shortName(t.name), (count.get(shortName(t.name)) ?? 0) + 1);
  const full = [...thinkers].sort((a, b) => b.name.length - a.name.length).map((t) => ({ slug: t.slug, re: wholeName(t.name) }));
  const short = (list: ThinkerIndexItem[]) => list.map((t) => ({ slug: t.slug, re: wholeName(shortName(t.name)) }));
  return [
    ...full,
    ...short(thinkers.filter((t) => members.has(t.slug) && shortName(t.name).length >= 4)),
    ...short(thinkers.filter((t) => {
      const n = shortName(t.name);
      return !members.has(t.slug) && n.length >= 5 && count.get(n) === 1 && !AMBIGUOUS.has(n);
    })),
  ];
}

/** Splits a paragraph so the first mention of each thinker can be a link. */
function toRuns(text: string, patterns: NamePattern[]): TextRun[] {
  const hits: { from: number; to: number; slug: string }[] = [];
  for (const { slug, re } of patterns) {
    const m = re.exec(text);
    if (!m) continue;
    const from = m.index;
    const to = from + m[0].length;
    if (!hits.some((h) => h.slug === slug || (from < h.to && to > h.from))) hits.push({ from, to, slug });
  }
  hits.sort((a, b) => a.from - b.from);
  const runs: TextRun[] = [];
  let at = 0;
  for (const h of hits) {
    if (h.from > at) runs.push({ text: text.slice(at, h.from) });
    runs.push({ text: text.slice(h.from, h.to), slug: h.slug });
    at = h.to;
  }
  if (at < text.length) runs.push({ text: text.slice(at) });
  return runs;
}

export function schoolBook(
  school: { description: string; coreIdeas: string[] },
  /** The school's thinkers, those who should lead first. */
  members: string[],
  thinkers: ThinkerIndexItem[],
): { intro: TextRun[][]; sections: BookSection[]; plates: Plate[] } {
  const memberSet = new Set(members);
  const patterns = namePatterns(thinkers, memberSet);
  const intro: TextRun[][] = [];
  const sections: BookSection[] = [];
  for (const b of textBlocks(school.description)) {
    if (b.kind === "heading") sections.push({ id: headingId(b.text), title: curly(b.text), paragraphs: [] });
    else (sections.at(-1)?.paragraphs ?? intro).push(toRuns(curly(b.text), patterns));
  }

  const bySlug = new Map(thinkers.map((t) => [t.slug, t]));
  const used = new Set<string>();
  const ideas = school.coreIdeas.map(curly);
  const take = (slug: string | undefined): Plate | null => {
    const thinker = slug ? bySlug.get(slug) : undefined;
    if (!thinker) return null;
    used.add(thinker.slug);
    return { kind: "thinker", thinker };
  };
  const free = (slug: string) => !used.has(slug) && !!bySlug.get(slug)?.avatarUrl;

  const plates: Plate[] = [];
  for (const s of sections) {
    // The thinker the section names most, the school's own ahead of outsiders; then an idea; then whoever is left.
    const score = new Map<string, number>();
    for (const r of s.paragraphs.flat()) if (r.slug) score.set(r.slug, (score.get(r.slug) ?? 0) + (memberSet.has(r.slug) ? 1.5 : 1));
    const named = [...score].filter(([slug]) => free(slug)).sort((a, b) => b[1] - a[1])[0]?.[0];
    const idea = named ? undefined : ideas.shift();
    const plate = take(named) ?? (idea ? { kind: "idea" as const, text: idea } : take(members.find(free))) ?? plates.at(-1);
    if (plate) plates.push(plate);
  }
  return { intro, sections, plates };
}
