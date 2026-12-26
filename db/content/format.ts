import { z } from "zod";

/*
 * The shape of the content files in content/ (one JSON file per era, thinker, school, path and question, named
 * by its slug, and one folder per book). Items point at each other by slug. Long text is a list of
 * paragraphs; in the database the paragraphs are joined by a blank line.
 *
 * Limits match the admin forms (lib/admin/schemas.ts), so anything valid here can be saved there.
 */

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "lowercase letters, numbers and single dashes").max(120);
const year = z.number().int().min(-5000).max(3000).nullable();
const status = z.enum(["draft", "published"]);
const strength = z.enum(["strong", "medium", "weak"]);
const position = z.number().min(0).max(100);
/** Wikidata item ("Q9312") and English Wikipedia article: who or what the page is about, for search engines. */
const wikidataId = z.string().regex(/^Q[1-9]\d*$/, "a Wikidata id like Q9312").optional();
const wikipediaUrl = z.string().regex(/^https:\/\/en\.wikipedia\.org\/wiki\/\S+$/).max(500).optional();

const paragraphs = (max: number) =>
  z
    .array(z.string().trim().min(1))
    .refine((p) => p.join("\n\n").length <= max, `must be at most ${max} characters`);

export const eraFile = z.strictObject({
  slug,
  title: z.string().trim().min(1).max(200),
  /** Eras of one tradition follow each other in time; eras of different traditions overlap. */
  tradition: z.string().trim().min(1).max(100),
  startYear: year,
  endYear: year,
  description: z.string().max(5000),
});

const taughtLink = z.strictObject({
  thinker: slug,
  strength,
  /** What passed from one to the other, in a sentence. */
  note: z.string().trim().min(1).max(400).optional(),
});
const influenceLink = taughtLink.extend({
  /** "critic": they argued against this thinker; "disputed": scholars doubt the link. */
  nature: z.enum(["critic", "disputed"]).optional(),
});

export const workFile = z.strictObject({
  title: z.string().trim().min(1).max(300),
  /** Negative = BC; 0 when unknown. */
  year: z.number().int().min(-5000).max(3000),
  synopsis: z.string().max(5000),
  /** A short passage from the work, shown with it. */
  excerpt: z.string().max(5000).optional(),
  /** Where a free copy can be read elsewhere. */
  url: z.string().regex(/^https?:\/\/\S+$/i).max(1000).optional(),
  /** The slug of one of this thinker's books in content/books/, read in the app. */
  text: slug.optional(),
});

const url = z.string().regex(/^https?:\/\/\S+$/i).max(1000);

/** Where a portrait came from, for the credit line under it. Public-domain images say so in `license`. */
const portraitCredit = z.strictObject({
  /** The artist or photographer, or "Unknown". */
  author: z.string().trim().min(1).max(200),
  /** e.g. "Public domain", "CC BY-SA 4.0". */
  license: z.string().trim().min(1).max(100),
  licenseUrl: url.optional(),
  /** The file's page, e.g. on Wikimedia Commons. */
  source: url,
  /** Only when the picture is not a portrait: what it shows, e.g. "Title page of his dissertation, 1734". */
  shows: z.string().trim().min(1).max(200).optional(),
});

/** What a claim on the page rests on: list a source only when the claim was checked against it. */
export const sourceFile = z.strictObject({
  /** The claim, in a few words. */
  supports: z.string().trim().min(1).max(200),
  /** The source in full: author, title, and the place in it. */
  citation: z.string().trim().min(1).max(400),
  url: url.optional(),
  /** One of this thinker's books in content/books/, and the chapter (1-based) the claim rests on. */
  text: slug.optional(),
  chapter: z.number().int().min(1).optional(),
});

/** The same for a school or a path, whose claims rest on works published elsewhere rather than on one thinker's books. */
const outsideSources = z.array(sourceFile.omit({ text: true, chapter: true })).max(20).optional();

/** Which books to read first. The labels (start here, then, save for later) follow from the order. */
export const startHereFile = z.strictObject({
  intro: z.string().trim().min(1).max(300),
  books: z
    .array(
      z.strictObject({
        /** A book in content/books/, of any thinker. */
        text: slug,
        chapter: z.number().int().min(1),
        /** The place it opens at, after "Open": "the First Essay". */
        open: z.string().trim().min(1).max(60),
        why: z.string().trim().min(1).max(400),
      }),
    )
    .min(2)
    .max(4),
  quick: z.strictObject({ text: slug, chapter: z.number().int().min(1), what: z.string().trim().min(1).max(200) }).optional(),
});

export const thinkerFile = z.strictObject({
  slug,
  name: z.string().trim().min(1).max(200),
  status,
  era: slug.nullable(),
  /** Negative = BC. */
  birthYear: year,
  deathYear: year,
  /** Approximate dates, shown with "c.": the birth, or both. */
  circa: z.enum(["birth", "both"]).optional(),
  /** Other spellings and names people search by. */
  otherNames: z.array(z.string().trim().min(1).max(100)).max(12).optional(),
  coreBranch: z.string().max(100),
  hookQuote: z.string().max(500),
  shortSummary: z.string().max(2000),
  /** /media/portraits/… (uploaded in /admin), or "" for initials. */
  avatarUrl: z.string().regex(/^(\/media\/portraits\/[A-Za-z0-9._-]+)?$/),
  portraitCredit: portraitCredit.optional(),
  networkX: position,
  networkY: position,
  wikidataId,
  wikipediaUrl,
  /** Thinkers this one taught directly. */
  taught: z.array(taughtLink),
  /** Thinkers this one influenced without teaching them. */
  influenced: z.array(influenceLink),
  keyTakeaways: z.array(z.string().trim().min(1).max(500)).max(30),
  biography: paragraphs(50_000),
  importantWorks: z.array(workFile).max(50),
  sources: z.array(sourceFile).max(20).optional(),
  startHere: startHereFile.optional(),
});

export const schoolFile = z.strictObject({
  slug,
  title: z.string().trim().min(1).max(200),
  status,
  /** Display label, e.g. "c. 470–399 BC". */
  eraRange: z.string().max(100),
  /** Negative = BC. Used for ordering. */
  startYear: year,
  tagline: z.string().max(200),
  networkX: position.nullable(),
  networkY: position.nullable(),
  wikidataId,
  wikipediaUrl,
  /** In order; `key` marks a key thinker. */
  members: z.array(z.strictObject({ thinker: slug, key: z.boolean() })),
  /** Schools this one influenced or gave rise to. */
  ledTo: z.array(slug),
  coreIdeas: z.array(z.string().trim().min(1).max(500)).max(30),
  description: paragraphs(20_000),
  sources: outsideSources,
});

const stepBase = { title: z.string().trim().min(1).max(300), description: z.string().max(5000) };

export const stepFile = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("philosopher"), thinker: slug, ...stepBase }),
  z.strictObject({ type: z.literal("school"), school: slug, ...stepBase }),
  z.strictObject({ type: z.literal("reading"), ...stepBase, content: paragraphs(50_000) }),
]);

export const pathFile = z.strictObject({
  slug,
  title: z.string().trim().min(1).max(300),
  status,
  description: z.string().trim().min(1).max(5000),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]),
  estimatedMinutes: z.number().int().min(0).max(10_000),
  tags: z.array(z.string().trim().min(1).max(50)).max(20),
  steps: z.array(stepFile).max(100),
  sources: outsideSources,
});

const line = (max: number) => z.string().trim().min(1).max(max);

const questionVoice = z.strictObject({
  thinker: slug,
  answer: line(80),
  text: line(500),
  /** Word for word from the chapter in `source`; "…" marks words left out. The push checks it against the book. */
  quote: line(400).optional(),
  source: z.strictObject({ label: line(200), text: slug.optional(), chapter: z.number().int().min(1).optional() }),
});

/** One page per big question: two thinkers who disagree at the top, then rounds of two. */
export const questionFile = z.strictObject({
  slug,
  title: line(120),
  /** What philosophers call it: "Free will". */
  topic: line(60),
  status,
  /** Place in the list; the first is the wide one. */
  position: z.number().int().min(1),
  summary: line(400),
  sides: z.array(z.strictObject({ thinker: slug, answer: line(80) })).length(2),
  opening: z.array(line(800)).min(1).max(4),
  stands: z.array(z.strictObject({ answer: line(100), thinkers: z.array(slug).min(1) })).min(2).max(4),
  rounds: z.array(z.strictObject({ question: line(120), voices: z.array(questionVoice).length(2) })).min(2).max(6),
  related: z.array(z.strictObject({ question: slug, why: line(160) })).max(4),
  sources: z.array(z.strictObject({ citation: line(300), url: url.optional() })).max(20),
});

/**
 * content/books/<slug>/book.json. The chapters' text is in 001.txt, 002.txt… next to it, one file per
 * entry of `chapters`, in reading order, in the reader's markup (see text_chapters in db/schema.ts).
 */
export const bookFile = z.strictObject({
  slug,
  /** The thinker whose book it is; the reader lives at /philosophers/<thinker>/read/<slug>. */
  thinker: slug,
  title: z.string().trim().min(1).max(300),
  /** Who wrote it, when that is not the thinker it is kept under. */
  author: z.string().trim().min(1).max(200).optional(),
  /** Empty when the book was written in English. */
  translator: z.string().max(200),
  /** Where the text was taken from, for the credit line. */
  sourceName: z.string().max(200),
  sourceUrl: z.union([z.literal(""), z.string().regex(/^https?:\/\/\S+$/i).max(1000)]),
  /** The chapter (1-based) where the author's own text starts, after a translator's introduction. */
  startChapter: z.number().int().min(1),
  /** In reading order. `part` groups chapters in the contents ("First Part"); empty for none. */
  chapters: z.array(z.strictObject({ part: z.string().max(300), title: z.string().trim().min(1).max(300) })).min(1),
});

export type BookFile = z.infer<typeof bookFile>;
/** A book with its chapters' text, in the order of `chapters`. */
export type Book = BookFile & { bodies: string[] };

/** Words in a chapter, as the reader counts them. */
export const countWords = (s: string) => (s.match(/[A-Za-zÀ-ÿ0-9’']+/g) ?? []).length;

/** The name of a chapter's text file: 001.txt for the first. */
export const chapterFile = (position: number) => `${String(position).padStart(3, "0")}.txt`;

export type EraFile = z.infer<typeof eraFile>;
export type ThinkerFile = z.infer<typeof thinkerFile>;
export type WorkFile = z.infer<typeof workFile>;
export type SchoolFile = z.infer<typeof schoolFile>;
export type StepFile = z.infer<typeof stepFile>;
export type PathFile = z.infer<typeof pathFile>;
export type QuestionFile = z.infer<typeof questionFile>;

export type Content = {
  eras: EraFile[];
  thinkers: ThinkerFile[];
  schools: SchoolFile[];
  paths: PathFile[];
  questions: QuestionFile[];
};

export const KINDS = ["eras", "thinkers", "schools", "paths", "questions"] as const;
export type Kind = (typeof KINDS)[number];

export const SCHEMAS = { eras: eraFile, thinkers: thinkerFile, schools: schoolFile, paths: pathFile, questions: questionFile } as const;

/* ── Text helpers ──────────────────────────────────────────────────────── */

export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function fromParagraphs(paragraphs: string[]): string {
  return paragraphs.join("\n\n");
}

/**
 * Puts an item in its canonical form: lists whose order means nothing are sorted, and optional work
 * fields that are empty are left out. Files are written in this form and compared in it, so a pull
 * followed by a push changes nothing.
 */
/** Optional identity fields are left out of the files when empty. */
function withoutEmpty<T extends { wikidataId?: string; wikipediaUrl?: string }>(item: T): T {
  return Object.fromEntries(
    Object.entries(item).filter(([k, v]) => !((k === "wikidataId" || k === "wikipediaUrl") && !v)),
  ) as T;
}

const orderedSources = (sources: SchoolFile["sources"]) =>
  // jsonb reorders keys, so rebuild them in a fixed order for pull → push to compare equal.
  sources?.length ? { sources: sources.map((s) => ({ supports: s.supports, citation: s.citation, ...(s.url ? { url: s.url } : {}) })) } : {};

export function canonical<K extends Kind>(kind: K, item: Content[K][number]): Content[K][number] {
  if (kind === "thinkers") {
    const p = item as ThinkerFile;
    // One key order, so a file with a note added anywhere compares equal to the database.
    const link = <L extends ThinkerFile["influenced"][number]>(l: L) =>
      ({ thinker: l.thinker, strength: l.strength, ...(l.nature && { nature: l.nature }), ...(l.note && { note: l.note }) });
    const byThinker = (a: { thinker: string }, b: { thinker: string }) => a.thinker.localeCompare(b.thinker);
    return {
      ...withoutEmpty(p),
      taught: [...p.taught].sort(byThinker).map(link),
      influenced: [...p.influenced].sort(byThinker).map(link),
      // jsonb reorders keys, so rebuild in a fixed order for pull → push to compare equal.
      ...(p.portraitCredit && {
        portraitCredit: {
          author: p.portraitCredit.author,
          license: p.portraitCredit.license,
          ...(p.portraitCredit.licenseUrl ? { licenseUrl: p.portraitCredit.licenseUrl } : {}),
          source: p.portraitCredit.source,
          ...(p.portraitCredit.shows ? { shows: p.portraitCredit.shows } : {}),
        },
      }),
      importantWorks: p.importantWorks.map((w) => ({
        title: w.title,
        year: w.year,
        synopsis: w.synopsis,
        ...(w.excerpt ? { excerpt: w.excerpt } : {}),
        ...(w.url ? { url: w.url } : {}),
        ...(w.text ? { text: w.text } : {}),
      })),
      ...(p.sources?.length && {
        sources: p.sources.map((s) => ({
          supports: s.supports,
          citation: s.citation,
          ...(s.url ? { url: s.url } : {}),
          ...(s.text ? { text: s.text } : {}),
          ...(s.chapter ? { chapter: s.chapter } : {}),
        })),
      }),
      ...(p.startHere && {
        startHere: {
          intro: p.startHere.intro,
          books: p.startHere.books.map((b) => ({ text: b.text, chapter: b.chapter, open: b.open, why: b.why })),
          ...(p.startHere.quick && {
            quick: { text: p.startHere.quick.text, chapter: p.startHere.quick.chapter, what: p.startHere.quick.what },
          }),
        },
      }),
    } satisfies ThinkerFile as Content[K][number];
  }
  // The body is stored as jsonb, which reorders keys: parsing puts them back in the shape's order.
  if (kind === "questions") return questionFile.parse(item) as Content[K][number];
  if (kind === "schools") {
    const s = item as SchoolFile;
    return { ...withoutEmpty(s), ledTo: [...s.ledTo].sort(), ...orderedSources(s.sources) } satisfies SchoolFile as Content[K][number];
  }
  if (kind === "paths") {
    const p = item as PathFile;
    return { ...p, ...orderedSources(p.sources) } satisfies PathFile as Content[K][number];
  }
  return item;
}

/** Key order of the written files: short fields first, long text last. */
export function serialize(kind: Kind, item: Content[Kind][number]): string {
  const schema = SCHEMAS[kind];
  const ordered = Object.fromEntries(
    Object.keys(schema.shape)
      .filter((k) => k in item)
      .map((k) => [k, (item as Record<string, unknown>)[k]]),
  );
  return JSON.stringify(canonical(kind, ordered as Content[Kind][number]), null, 2) + "\n";
}
