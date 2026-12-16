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
};

/** The name used in running copy ("Ask Plato…", "Before Hegel"). */
export function lastName(t: { slug: string; name: string }): string {
  if (LAST_NAMES[t.slug]) return LAST_NAMES[t.slug];
  const name = t.name.replace(/\s*\([^)]*\)$/, "");
  // "Diogenes of Sinope", "Zeno of Elea": the person is the first word, not the place.
  const ofPlace = name.match(/^(\S+) of /);
  if (ofPlace) return ofPlace[1];
  return name.split(" ").at(-1) ?? t.name;
}
