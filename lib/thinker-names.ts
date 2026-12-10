/** The name the map and its panel show (design-mockups/r4-3.html): the familiar form of a few long names. */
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
};

/** The name used in running copy ("Ask Plato…", "Before Hegel"), as in the mockups. */
export function lastName(t: { slug: string; name: string }): string {
  return LAST_NAMES[t.slug] ?? t.name.replace(/\s*\([^)]*\)$/, "").split(" ").at(-1) ?? t.name;
}
