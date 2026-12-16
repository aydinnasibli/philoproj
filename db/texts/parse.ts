/*
 * Turns a Project Gutenberg plain-text book into chapters for the in-app reader.
 *
 * The text is cut into blocks at blank lines. Each book's rules (books.ts) say where reading
 * starts and stops, which heading blocks open a new chapter or part, and which are headings
 * inside a chapter. The output body uses the small markup the reader renders (see text_chapters
 * in db/schema.ts):
 *   "## Heading"   a heading inside the chapter
 *   "> line"       verse or a quotation, line breaks kept
 *   "| line"       a table or diagram laid out in columns, spacing kept
 *   "^ note"       a translator's or editor's note
 *   anything else  a paragraph, unwrapped onto one line
 */

export type BookRules = {
  /** The first block of the reading text (skips Gutenberg's title page and contents). */
  start: RegExp;
  /** For a book in several files: where reading starts in each file after the first. */
  continueAt?: RegExp[];
  /** Use the Nth block matching `start` (1-based), when the contents list repeats the same heading. */
  startAt?: number;
  /** Stop before the first block matching this (an index, a glossary). */
  end?: RegExp;
  /** A heading that opens a new chapter. Tested against its first line. */
  chapter: RegExp;
  /** Chapters opened at a block with no heading of its own: the block stays in the text. */
  insert?: { at: RegExp; title: string }[];
  /** A heading that opens a new part, a group of chapters in the contents. Not a chapter by itself. */
  part?: RegExp;
  /** A heading inside a chapter. */
  heading?: RegExp;
  /** Every one-line block in capitals is a heading inside the chapter. */
  capsHeadings?: boolean;
  /** A chapter or part heading may be followed by its name in a block of its own ("CHAPTER I." then "OF WORDS."). */
  subtitles?: boolean;
  /** Chapters whose title matches are the translator's or editor's, not the author's: reading starts after them. */
  front?: RegExp;
  /** Chapters whose title matches stand outside the book's parts (an editor's appendix after the last part). */
  back?: RegExp;
  /** The book repeats its chapter headings for the notes at the end: add them to the first chapter of that name. */
  repeatsAreNotes?: boolean;
  /** Blocks dropped wherever they appear. */
  drop?: RegExp[];
  /** Chapter and part titles to change once parsed: [pattern, replacement]. */
  rename?: [RegExp, string][];
  /** Chapters longer than this many words are cut into numbered pieces at a heading or paragraph. */
  maxWords?: number;
};

export type ParsedChapter = { part: string; title: string; body: string; wordCount: number; front: boolean };

/** The book itself, without Gutenberg's header and licence. */
export function stripGutenberg(raw: string): string {
  const text = raw.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const start = text.search(/^\*\*\* ?START OF (THE|THIS) PROJECT GUTENBERG EBOOK.*$/m);
  const end = text.search(/^\*\*\* ?END OF (THE|THIS) PROJECT GUTENBERG EBOOK/m);
  if (start < 0 || end < 0) throw new Error("No Project Gutenberg start/end markers found");
  return text.slice(text.indexOf("\n", start) + 1, end);
}

type Block = { lines: string[]; first: string; rest: string; flat: string };

const tidy = (s: string) => s.replace(/(?<!-)--(?!-)/g, "—").replace(/\s+/g, " ").trim();

function blocks(text: string): Block[] {
  return text
    .split(/\n[ \t]*\n/)
    .map((b) => b.replace(/^\n+|\s+$/g, ""))
    .filter((b) => b.trim() !== "")
    .map((b) => {
      // Gutenberg's mail-safe escape: ">From" at the start of a line.
      const lines = b.split("\n").map((l) => l.replace(/^>From\b/, "From"));
      const trimmed = lines.map((l) => l.trim());
      return { lines, first: tidy(trimmed[0]), rest: tidy(trimmed.slice(1).join(" ")), flat: tidy(trimmed.join(" ")) };
    });
}

/** A block short enough to be a heading: one line, or up to three with no lower-case letters. */
const isHeading = (b: Block) =>
  b.lines.length === 1 ? b.flat.length < 140 : b.lines.length <= 3 && b.flat.length < 200 && !/[a-z]/.test(b.flat);

/** A heading wrapped over a few lines, recognised by its first line ("Section II. Of the Logical… / § 5"). */
const isWrappedHeading = (b: Block, re: RegExp) => b.lines.length <= 3 && b.flat.length < 220 && re.test(b.first);

/** The name under a chapter heading: a short block in capitals, or one short line with no full stop. */
const isSubtitle = (b: Block) =>
  (b.lines.length <= 4 && b.flat.length < 300 && !/[a-z]/.test(b.flat)) ||
  (b.lines.length === 1 && b.flat.length < 120 && !/[.?!]$/.test(b.flat) && !/^\d/.test(b.flat));

/** A heading that is only a label and a number: "BOOK III", "CHAPTER XI.", "PART IV:". */
const isLabel = (s: string) => /^(BOOK|CHAPTER|CHAP|PART|SECTION|LETTER)\.? +[IVXLC\d]+[.:]?$/i.test(s.trim());

const isCaps = (b: Block) => b.lines.length === 1 && b.flat.length < 90 && /[A-Z]{2}/.test(b.flat) && !/[a-z]/.test(b.flat);

const SMALL = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "into", "nor", "of", "on", "or", "the", "to", "upon", "with"]);
const ROMAN = /^[IVXLCDM]+[.,:;]?$/;

/** "BOOK II. OF THE ORIGIN OF IDEAS." → "Book II. Of the Origin of Ideas". Mixed-case titles keep their case. */
export function titleCase(s: string): string {
  let t = s
    .replace(/\[\d+\]/g, "")
    .replace(/\s*§ ?\d+\s*$/, "")
    .replace(/[.:,]\s*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  // Mixed case is kept, except a label in capitals at the start ("SECTION I. Of Space").
  if (/[a-z]/.test(t.replace(/_[^_]*_/g, ""))) return t.replace(/^(BOOK|SECTION|CHAPTER|PART)\b/, (w) => w[0] + w.slice(1).toLowerCase());
  t = t
    .split(/( +|—)/)
    .map((w, i) => {
      if (/^( +|—)$/.test(w) || ROMAN.test(w)) return w;
      const lower = w.toLowerCase();
      if (i > 0 && SMALL.has(lower.replace(/[^a-z]/g, ""))) return lower;
      return lower.replace(/^([^a-zà-ÿæœ]*)([a-zà-ÿæœ])/, (_, pre: string, ch: string) => pre + ch.toUpperCase());
    })
    .join("");
  // Capitalise again after a full stop, colon or dash inside the title ("Book I. Of…").
  return t.replace(/([.:—] ?)([a-zà-ÿ])/g, (m, sep: string, ch: string) => (sep.trim() ? sep + ch.toUpperCase() : m));
}

/** A heading's title. A label line ("CHAPTER IV.") is followed by ". " and the name; a wrapped name runs on. */
function headingTitle(b: Block, subtitle?: Block): string {
  const name = [b.rest, subtitle?.flat].filter(Boolean).join(" ");
  if (!name) return titleCase(b.first);
  return isLabel(b.first) ? `${titleCase(b.first)}. ${titleCase(name)}` : titleCase(b.flat + (subtitle ? ` ${subtitle.flat}` : ""));
}

const words = (s: string) => (s.match(/[A-Za-zÀ-ÿ0-9’']+/g) ?? []).length;

/** One block of reading text, in the reader's markup. */
function render(b: Block): string {
  const indents = b.lines.map((l) => l.match(/^ */)![0].length);
  const minIndent = Math.min(...indents);
  // Notes start "[12]"; Gutenberg also sets them off by an indent and may start them "Note".
  if (/^\[\d+[a-z]?\]/.test(b.flat) || (minIndent >= 1 && /^\[?Note\b/i.test(b.flat))) return `^ ${b.flat}`;
  // Columns lined up with runs of spaces: keep the spacing (shown in a fixed-width box).
  if (b.lines.length > 1 && b.lines.filter((l) => /\S {3,}\S/.test(l.trim())).length >= Math.max(1, b.lines.length / 3)) {
    return b.lines.map((l) => `| ${l.slice(minIndent).replace(/\s+$/, "")}`).join("\n");
  }
  const lengths = b.lines.map((l) => l.trim().length);
  const longest = Math.max(...lengths);
  // Prose set in from the margin is a quotation: one line, shown set in.
  const prose = lengths.slice(0, -1).every((n) => n >= 50);
  if (minIndent >= 2 && prose) return `> ${b.flat}`;
  // Other indented blocks, and blocks of short lines, are verse or a list: keep their lines.
  if ((minIndent >= 2 && b.lines.length > 1) || (b.lines.length >= 3 && longest < 48)) {
    return b.lines.map((l) => `> ${tidy(l)}`).join("\n");
  }
  return b.flat;
}

export function parseBook(texts: string[], rules: BookRules): ParsedChapter[] {
  const all = texts.flatMap((t, n) => {
    const list = blocks(stripGutenberg(t));
    if (n === 0) return list;
    const re = rules.continueAt?.[n - 1];
    const at = re ? list.findIndex((b) => re.test(b.flat)) : 0;
    if (at < 0) throw new Error(`Start of file ${n + 1} not found: ${re}`);
    return list.slice(at);
  });

  const starts = all.flatMap((b, i) => (rules.start.test(b.flat) || rules.start.test(b.first) ? [i] : []));
  const from = starts[(rules.startAt ?? 1) - 1] ?? -1;
  if (from < 0) throw new Error(`Start not found: ${rules.start} (#${rules.startAt ?? 1})`);
  let to = rules.end ? all.findIndex((b, i) => i > from && rules.end!.test(b.flat)) : -1;
  if (to < 0) to = all.length;

  type Draft = { part: string; title: string; out: string[] };
  const chapters: Draft[] = [];
  const byTitle = new Map<string, Draft>();
  let part = "";
  // Held in an object so the closure below and the loop see the same chapter.
  const at: { chapter: Draft | null; notes: boolean } = { chapter: null, notes: false };

  const rename = (title: string) => (rules.rename ?? []).reduce((t, [re, to]) => t.replace(re, to), title);

  const open = (raw: string): Draft => {
    const title = rename(raw);
    const seen = byTitle.get(title);
    if (rules.repeatsAreNotes && seen) {
      // The same heading again: these are that chapter's notes.
      at.notes = true;
      seen.out.push("## Notes");
      return (at.chapter = seen);
    }
    const draft: Draft = { part: rules.back?.test(title) ? "" : part, title, out: [] };
    chapters.push(draft);
    byTitle.set(title, draft);
    at.notes = false;
    return (at.chapter = draft);
  };

  for (let i = from; i < to; i++) {
    const b = all[i];
    if (rules.drop?.some((re) => re.test(b.flat))) continue;
    const head = isHeading(b);
    // The name under a label heading, when the book sets it in a block of its own.
    const subtitleOf = (x: Block) => {
      const next = all[i + 1];
      const own = (re?: RegExp) => re && (re.test(next.first) || re.test(next.flat));
      if (!rules.subtitles || !next || x.rest || !isLabel(x.first) || !isSubtitle(next)) return undefined;
      if (own(rules.chapter) || own(rules.part) || own(rules.heading)) return undefined;
      i++;
      return next;
    };

    if (rules.part && ((head && (rules.part.test(b.first) || rules.part.test(b.flat))) || isWrappedHeading(b, rules.part))) {
      part = rename(headingTitle(b, subtitleOf(b)));
      continue;
    }
    if ((head && (rules.chapter.test(b.first) || rules.chapter.test(b.flat))) || isWrappedHeading(b, rules.chapter)) {
      open(headingTitle(b, subtitleOf(b)));
      continue;
    }
    const inserted = rules.insert?.find((x) => x.at.test(b.flat));
    const c = inserted ? open(inserted.title) : (at.chapter ?? open("Opening"));
    if (head && (rules.heading?.test(b.first) || rules.heading?.test(b.flat) || (rules.capsHeadings && isCaps(b)))) {
      c.out.push(`## ${headingTitle(b)}`);
      continue;
    }
    const block = render(b);
    // In a notes section every block is a note.
    c.out.push(at.notes && !block.startsWith("^ ") ? `^ ${block.replace(/^> /gm, "")}` : block);
  }

  const result: ParsedChapter[] = [];
  for (const c of chapters) {
    const body = c.out.filter(Boolean);
    if (!body.some((x) => !x.startsWith("## "))) continue; // a heading with nothing under it
    const front = Boolean(rules.front?.test(c.title));
    for (const piece of cut(body, rules.maxWords ?? 12_000)) {
      result.push({
        part: c.part,
        title: piece.n > 1 ? `${c.title} (${piece.i} of ${piece.n})` : c.title,
        body: piece.blocks.join("\n\n"),
        wordCount: words(piece.blocks.join(" ")),
        front,
      });
    }
  }
  return result;
}

/** Cuts a long chapter into pieces of about equal length, preferring to cut before a heading. */
function cut(body: string[], max: number): { i: number; n: number; blocks: string[] }[] {
  const total = words(body.join(" "));
  if (total <= max) return [{ i: 1, n: 1, blocks: body }];
  const n = Math.ceil(total / max);
  const target = total / n;
  const pieces: string[][] = [[]];
  let done = 0; // words in finished pieces
  let count = 0; // words in the current piece
  for (const block of body) {
    const w = words(block);
    const goal = target * pieces.length; // where this piece should end, counted from the start
    const atHeading = block.startsWith("## ") && done + count >= goal - target * 0.2;
    const pastMiddle = done + count + w / 2 > goal;
    const piece = pieces[pieces.length - 1];
    if (piece.length > 0 && pieces.length < n && (atHeading || pastMiddle)) {
      done += count;
      pieces.push([block]);
      count = w;
    } else {
      piece.push(block);
      count += w;
    }
  }
  return pieces.map((blocks, i) => ({ i: i + 1, n: pieces.length, blocks }));
}
