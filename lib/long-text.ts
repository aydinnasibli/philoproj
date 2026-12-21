/**
 * Long text stored as paragraphs joined by blank lines (a school's description). A paragraph starting
 * "## " is a subheading, as in the reader's chapter markup. The paragraphs before the first subheading
 * are the summary that panels, cards, meta descriptions and schema use; the full page shows everything.
 */
export type TextBlock = { kind: "heading" | "paragraph"; text: string };

export function textBlocks(text: string): TextBlock[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith("## ") ? { kind: "heading", text: p.slice(3).trim() } : { kind: "paragraph", text: p }));
}

/** The paragraphs before the first subheading. */
export function introParagraphs(text: string): string[] {
  const blocks = textBlocks(text);
  const end = blocks.findIndex((b) => b.kind === "heading");
  return (end === -1 ? blocks : blocks.slice(0, end)).map((b) => b.text);
}

export const introText = (text: string) => introParagraphs(text).join("\n\n");

/** "What the Stoics believed" → "what-the-stoics-believed", for in-page links. */
export const headingId = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
