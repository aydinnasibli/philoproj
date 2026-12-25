import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { type Book, bookFile, chapterFile, type Content, KINDS, type Kind, SCHEMAS, serialize } from "./format";

/** content/ at the repo root. Scripts run from the repo root (npm run …). */
export const CONTENT_DIR = join(process.cwd(), "content");

const dirOf = (kind: Kind) => join(CONTENT_DIR, kind);
const BOOKS_DIR = join(CONTENT_DIR, "books");

function jsonFiles(kind: Kind): string[] {
  try {
    return readdirSync(dirOf(kind))
      .filter((f) => f.endsWith(".json"))
      .sort();
  } catch {
    return [];
  }
}

/**
 * Reads every content file, checks each against its shape, that it is named after its slug, and that
 * every slug it points at exists. Throws one error listing every problem found.
 */
export function readContent(): Content {
  const problems: string[] = [];
  const content: Content = { eras: [], thinkers: [], schools: [], paths: [], questions: [] };

  for (const kind of KINDS) {
    for (const file of jsonFiles(kind)) {
      const where = `content/${kind}/${file}`;
      let raw: unknown;
      try {
        raw = JSON.parse(readFileSync(join(dirOf(kind), file), "utf8"));
      } catch (err) {
        problems.push(`${where}: not valid JSON (${(err as Error).message})`);
        continue;
      }
      const parsed = SCHEMAS[kind].safeParse(raw);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) problems.push(`${where}: ${issue.path.join(".") || "(file)"}: ${issue.message}`);
        continue;
      }
      if (`${parsed.data.slug}.json` !== file) problems.push(`${where}: slug "${parsed.data.slug}" does not match the file name`);
      (content[kind] as unknown[]).push(parsed.data);
    }
  }

  const eras = new Set(content.eras.map((e) => e.slug));
  const thinkers = new Set(content.thinkers.map((p) => p.slug));
  const schools = new Set(content.schools.map((s) => s.slug));
  const check = (ok: boolean, message: string) => {
    if (!ok) problems.push(message);
  };

  for (const p of content.thinkers) {
    const where = `content/thinkers/${p.slug}.json`;
    if (p.era) check(eras.has(p.era), `${where}: unknown era "${p.era}"`);
    for (const [list, links] of [["taught", p.taught], ["influenced", p.influenced]] as const) {
      const seen = new Set<string>();
      for (const l of links) {
        check(thinkers.has(l.thinker), `${where}: ${list}: unknown thinker "${l.thinker}"`);
        check(l.thinker !== p.slug, `${where}: ${list}: a thinker cannot link to themself`);
        check(!seen.has(l.thinker), `${where}: ${list}: "${l.thinker}" is listed twice`);
        seen.add(l.thinker);
      }
    }
  }
  for (const s of content.schools) {
    const where = `content/schools/${s.slug}.json`;
    const seen = new Set<string>();
    for (const m of s.members) {
      check(thinkers.has(m.thinker), `${where}: members: unknown thinker "${m.thinker}"`);
      check(!seen.has(m.thinker), `${where}: members: "${m.thinker}" is listed twice`);
      seen.add(m.thinker);
    }
    for (const to of s.ledTo) {
      check(schools.has(to), `${where}: ledTo: unknown school "${to}"`);
      check(to !== s.slug, `${where}: ledTo: a school cannot lead to itself`);
    }
    check(new Set(s.ledTo).size === s.ledTo.length, `${where}: ledTo: a school is listed twice`);
  }
  for (const path of content.paths) {
    const where = `content/paths/${path.slug}.json`;
    for (const step of path.steps) {
      if (step.type === "philosopher") check(thinkers.has(step.thinker), `${where}: step "${step.title}": unknown thinker "${step.thinker}"`);
      if (step.type === "school") check(schools.has(step.school), `${where}: step "${step.title}": unknown school "${step.school}"`);
    }
  }

  const questions = new Set(content.questions.map((q) => q.slug));
  for (const q of content.questions) {
    const where = `content/questions/${q.slug}.json`;
    const named = [...q.sides, ...q.rounds.flatMap((r) => r.voices)].map((v) => v.thinker).concat(q.stands.flatMap((s) => s.thinkers));
    for (const slug of new Set(named)) check(thinkers.has(slug), `${where}: unknown thinker "${slug}"`);
    for (const r of q.related) check(questions.has(r.question) && r.question !== q.slug, `${where}: related: no other question "${r.question}"`);
  }

  if (problems.length) throw new Error(`The content files have ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  return content;
}

/** Writes every item to its file, and removes files of items that are no longer there. Returns what changed. */
export function writeContent(content: Content): { written: string[]; removed: string[] } {
  const written: string[] = [];
  const removed: string[] = [];
  for (const kind of KINDS) {
    mkdirSync(dirOf(kind), { recursive: true });
    const keep = new Set<string>();
    for (const item of content[kind]) {
      const file = `${item.slug}.json`;
      keep.add(file);
      const path = join(dirOf(kind), file);
      const next = serialize(kind, item);
      let current = "";
      try {
        current = readFileSync(path, "utf8");
      } catch {
        // New file.
      }
      if (current !== next) {
        writeFileSync(path, next);
        written.push(`${kind}/${file}`);
      }
    }
    for (const file of jsonFiles(kind)) {
      if (!keep.has(file)) {
        rmSync(join(dirOf(kind), file));
        removed.push(`${kind}/${file}`);
      }
    }
  }
  return { written, removed };
}

/** Whether every part of a quote (between "…") appears in the text, in order, ignoring italics, line breaks and quote styles. */
function isQuotedFrom(quote: string, body: string): boolean {
  const plain = (s: string) => s.replace(/^[>^] ?/gm, "").replace(/[_"“”‘’']/g, "").replace(/\[\d+\]/g, "").replace(/\s+/g, " ").toLowerCase();
  const text = plain(body);
  let from = 0;
  for (const part of plain(quote).split("…")) {
    const words = part.trim().replace(/[.,;:]$/, "");
    const at = text.indexOf(words, from);
    if (at < 0) return false;
    from = at + words.length;
  }
  return true;
}

/**
 * Reads every book in content/books/ (a folder per book: book.json and one text file per chapter) and
 * checks it: its shape, that the folder is named after its slug, that its thinker exists, that it has
 * exactly one text file per chapter, and that every work pointing at a book points at one of that
 * thinker's books. Throws one error listing every problem found.
 */
export function readBooks(content: Content): Book[] {
  const problems: string[] = [];
  const books: Book[] = [];
  const thinkers = new Set(content.thinkers.map((p) => p.slug));
  let folders: string[] = [];
  try {
    folders = readdirSync(BOOKS_DIR, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
  } catch {
    // No books yet.
  }

  for (const folder of folders) {
    const dir = join(BOOKS_DIR, folder);
    const where = `content/books/${folder}`;
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, "book.json"), "utf8"));
    } catch (err) {
      problems.push(`${where}/book.json: missing or not valid JSON (${(err as Error).message})`);
      continue;
    }
    const parsed = bookFile.safeParse(raw);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) problems.push(`${where}/book.json: ${issue.path.join(".") || "(file)"}: ${issue.message}`);
      continue;
    }
    const book = parsed.data;
    if (book.slug !== folder) problems.push(`${where}: slug "${book.slug}" does not match the folder name`);
    if (!thinkers.has(book.thinker)) problems.push(`${where}: unknown thinker "${book.thinker}"`);
    if (book.startChapter > book.chapters.length) problems.push(`${where}: startChapter ${book.startChapter} is past the last chapter`);

    const expected = book.chapters.map((_, i) => chapterFile(i + 1));
    const extra = readdirSync(dir).filter((f) => f !== "book.json" && !expected.includes(f));
    if (extra.length) problems.push(`${where}: files that are not chapters: ${extra.join(", ")}`);
    const bodies: string[] = [];
    for (const file of expected) {
      let body = "";
      try {
        body = readFileSync(join(dir, file), "utf8").replace(/\n+$/, "");
      } catch {
        problems.push(`${where}: chapter file ${file} is missing`);
        continue;
      }
      if (!body.trim()) problems.push(`${where}/${file}: empty`);
      bodies.push(body);
    }
    books.push({ ...book, bodies });
  }

  const owner = new Map(books.map((b) => [b.slug, b.thinker]));
  for (const p of content.thinkers) {
    for (const s of p.sources ?? []) {
      if (!s.text) continue;
      const book = books.find((b) => b.slug === s.text);
      if (book?.thinker !== p.slug) problems.push(`content/thinkers/${p.slug}.json: source "${s.supports}": no book "${s.text}" of this thinker`);
      else if (s.chapter && s.chapter > book.chapters.length) problems.push(`content/thinkers/${p.slug}.json: source "${s.supports}": "${s.text}" has no chapter ${s.chapter}`);
    }
    for (const b of [...(p.startHere?.books ?? []), ...(p.startHere?.quick ? [p.startHere.quick] : [])]) {
      const book = books.find((x) => x.slug === b.text);
      if (!book) problems.push(`content/thinkers/${p.slug}.json: startHere: no book "${b.text}" in content/books/`);
      else if (b.chapter > book.chapters.length) problems.push(`content/thinkers/${p.slug}.json: startHere: "${b.text}" has no chapter ${b.chapter}`);
    }
    for (const w of p.importantWorks) {
      if (!w.text) continue;
      const of = owner.get(w.text);
      if (!of) problems.push(`content/thinkers/${p.slug}.json: work "${w.title}": no book "${w.text}" in content/books/`);
      else if (of !== p.slug) problems.push(`content/thinkers/${p.slug}.json: work "${w.title}": book "${w.text}" belongs to ${of}`);
    }
  }

  for (const q of content.questions) {
    for (const v of q.rounds.flatMap((r) => r.voices)) {
      const where = `content/questions/${q.slug}.json: ${v.thinker}`;
      if (!v.source.text) {
        if (v.quote) problems.push(`${where}: a quote needs the book and chapter it comes from`);
        continue;
      }
      const body = books.find((b) => b.slug === v.source.text)?.bodies[(v.source.chapter ?? 1) - 1];
      if (body === undefined) problems.push(`${where}: no chapter ${v.source.chapter ?? 1} in "${v.source.text}"`);
      else if (v.quote && !isQuotedFrom(v.quote, body)) problems.push(`${where}: the quote is not in "${v.source.text}", chapter ${v.source.chapter ?? 1}`);
    }
  }

  if (problems.length) throw new Error(`The book files have ${problems.length} problem(s):\n  ${problems.join("\n  ")}`);
  return books;
}
