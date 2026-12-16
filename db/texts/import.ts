/*
 * Imports the public-domain books in books.ts into the database, so they can be read in the app.
 *
 *   npm run texts:import                       every book
 *   npm run texts:import -- republic ethics    only these (by slug)
 *   npm run texts:import -- --from <dir>       read pg<N>.txt files from a folder instead of downloading
 *   npm run texts:import -- --dry-run          parse and report, write nothing
 *
 * Each book is downloaded once from Project Gutenberg, stripped of Gutenberg's header and licence,
 * cut into chapters, and stored in `texts` / `text_chapters`; re-running replaces it. The thinker's
 * work of that title is pointed at it (and created if missing).
 *
 * The site caches content for weeks: after importing, save the thinker in /admin (or redeploy) so
 * the new text shows up.
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";
import * as t from "../schema";
import { BOOKS, type Book } from "./books";
import { parseBook } from "./parse";
import { sameWork } from "./works";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Rely on the shell environment.
}

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const fromIndex = args.indexOf("--from");
const fromDir = fromIndex >= 0 ? args[fromIndex + 1] : null;
const slugs = args.filter((a, i) => !a.startsWith("--") && i !== fromIndex + 1);

const gutenbergPage = (n: number) => `https://www.gutenberg.org/ebooks/${n}`;

async function readBook(n: number): Promise<string> {
  if (fromDir) return readFileSync(path.join(fromDir, `pg${n}.txt`), "utf8");
  const res = await fetch(`https://www.gutenberg.org/cache/epub/${n}/pg${n}.txt`);
  if (!res.ok) throw new Error(`Gutenberg #${n}: HTTP ${res.status}`);
  // Be gentle with Gutenberg: one book at a time, with a pause.
  await new Promise((r) => setTimeout(r, 1500));
  return res.text();
}

/** Splits rows into groups of at most ~`bytes` of text, so no single request gets too large. */
function chunks<T extends { body: string }>(rows: T[], bytes = 400_000): T[][] {
  const out: T[][] = [[]];
  let size = 0;
  for (const row of rows) {
    if (size + row.body.length > bytes && out[out.length - 1].length) {
      out.push([]);
      size = 0;
    }
    out[out.length - 1].push(row);
    size += row.body.length;
  }
  return out;
}

async function importBook(db: ReturnType<typeof drizzle<typeof t>>, book: Book) {
  const chapters = parseBook(await Promise.all(book.gutenberg.map(readBook)), book.rules);
  if (!chapters.length) throw new Error(`${book.slug}: no chapters parsed`);
  const startPosition = Math.max(1, chapters.findIndex((c) => !c.front) + 1);
  // The book's length is the author's own text, without a translator's introduction.
  const wordCount = chapters.slice(startPosition - 1).reduce((s, c) => s + c.wordCount, 0);
  const size = chapters.reduce((s, c) => s + c.body.length, 0);
  console.log(`  ${book.slug}: ${chapters.length} chapters, ${wordCount.toLocaleString()} words, ${(size / 1e6).toFixed(2)} MB`);
  if (dryRun) return;

  const [thinker] = await db
    .select({ id: t.philosophers.id, works: t.philosophers.importantWorks })
    .from(t.philosophers)
    .where(eq(t.philosophers.slug, book.philosopher))
    .limit(1);
  if (!thinker) throw new Error(`${book.slug}: no thinker "${book.philosopher}"`);

  const values = {
    philosopherId: thinker.id,
    slug: book.slug,
    title: book.title,
    translator: book.translator,
    sourceName: "Project Gutenberg",
    sourceUrl: gutenbergPage(book.gutenberg[0]),
    wordCount,
    startPosition,
  };
  const [text] = await db
    .insert(t.texts)
    .values(values)
    .onConflictDoUpdate({ target: [t.texts.philosopherId, t.texts.slug], set: { ...values, updatedAt: new Date() } })
    .returning({ id: t.texts.id });

  await db.delete(t.textChapters).where(eq(t.textChapters.textId, text.id));
  const rows = chapters.map((c, i) => ({ textId: text.id, position: i + 1, part: c.part, title: c.title, body: c.body, wordCount: c.wordCount }));
  for (const group of chunks(rows)) await db.insert(t.textChapters).values(group);

  // Point the thinker's work at the text, adding the work if the thinker doesn't list it yet.
  const works = thinker.works.map((w) => ({ ...w }));
  const work = works.find((w) => sameWork(w.title, book.work));
  if (work) {
    work.text = book.slug;
    work.url ||= gutenbergPage(book.gutenberg[0]);
  } else {
    works.push({ title: book.work, year: 0, synopsis: "", text: book.slug, url: gutenbergPage(book.gutenberg[0]) });
  }
  await db.update(t.philosophers).set({ importantWorks: works }).where(eq(t.philosophers.id, thinker.id));
}

async function main() {
  const books = slugs.length ? BOOKS.filter((b) => slugs.includes(b.slug)) : BOOKS;
  const unknown = slugs.filter((s) => !BOOKS.some((b) => b.slug === s));
  if (unknown.length) throw new Error(`Unknown book: ${unknown.join(", ")}`);

  const url = process.env.DATABASE_URL;
  if (!url && !dryRun) throw new Error("DATABASE_URL is not set.");
  const db = drizzle({ client: neon(url ?? "postgres://dry-run"), schema: t, casing: "snake_case" });

  console.log(`${dryRun ? "Parsing" : "Importing"} ${books.length} book(s)${fromDir ? ` from ${fromDir}` : " from Project Gutenberg"}…`);
  for (const book of books) await importBook(db, book);
  console.log(dryRun ? "Dry run: nothing written." : "Done. Save each thinker in /admin (or redeploy) to refresh the site's cache.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
