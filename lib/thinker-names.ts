/** The name the map and its panel show: the familiar form of a few long names. */
const SHORT_NAMES: Record<string, string> = {
  hegel: "G. W. F. Hegel",
  leibniz: "G. W. Leibniz",
  thales: "Thales",
  averroes: "Averroes",
  augustine: "Augustine",
  anselm: "Anselm",
  aquinas: "Aquinas",
};

export function shortName(t: { slug: string; name: string }): string {
  return SHORT_NAMES[t.slug] ?? t.name.replace(/\s*\([^)]*\)$/, "");
}

const LAST_NAMES: Record<string, string> = {
  thales: "Thales",
  "zeno-of-citium": "Zeno",
  augustine: "Augustine",
  anselm: "Anselm",
  averroes: "Averroes",
  aquinas: "Aquinas",
  "marcus-aurelius": "Marcus Aurelius",
  "de-beauvoir": "de Beauvoir",
  "du-bois": "Du Bois",
  "du-chatelet": "du Châtelet",
  "christine-de-pizan": "de Pizan",
  "harriet-taylor-mill": "Taylor Mill",
  "nicholas-of-cusa": "Cusa",
  "william-of-ockham": "Ockham",
  shaftesbury: "Shaftesbury",
  "sextus-empiricus": "Sextus",
  "sor-juana": "Sor Juana",
  "zera-yacob": "Zera Yacob",
  "kumarila-bhatta": "Kumarila",
  "jayarashi-bhatta": "Jayarashi",
  // Family name first, and too short or too common to stand alone.
  "gongsun-long": "Gongsun Long",
  "han-feizi": "Han Feizi",
  "wang-bi": "Wang Bi",
  "wang-yangming": "Wang Yangming",
  "zhu-xi": "Zhu Xi",
  "yi-hwang": "Yi Hwang",
};

/** The name used in running copy ("Ask Plato…", "Before Hegel"). */
export function lastName(t: { slug: string; name: string }): string {
  if (LAST_NAMES[t.slug]) return LAST_NAMES[t.slug];
  const name = t.name.replace(/\s*\([^)]*\)$/, "");
  // "Diogenes of Sinope", "Zeno of Elea": the person is the first word, not the place.
  const ofPlace = name.match(/^(\S+) of /);
  if (ofPlace) return ofPlace[1];
  if (name.startsWith("Ibn ")) return name;
  return name.split(" ").at(-1) ?? t.name;
}

/** No recorded death and born in modern times. The AI dialogue never speaks as a living person: it would put
 *  invented words in a real person's mouth (likeness and defamation risk). Ancient thinkers with an unknown
 *  death year are not caught, since their birth year is far older. */
export const isLiving = (p: { birthYear?: number | null; deathYear?: number | null }) => !p.deathYear && (p.birthYear ?? 0) > 1900;
