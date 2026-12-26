import type { Circa, LinkNature, PortraitCredit } from "@/db/schema";

export type InfluenceLink = { id: string; strength: "strong" | "medium" | "weak"; nature?: LinkNature };

export type PhilosopherNode = {
  _id: string;
  name: string;
  slug: string;
  coreBranch: string;
  hookQuote: string;
  shortSummary: string;
  avatarUrl: string;
  networkX: number;
  networkY: number;
  mentors: InfluenceLink[];
  students: InfluenceLink[];
  influences: InfluenceLink[];
};

export type PhilosopherListItem = {
  _id: string;
  name: string;
  slug: string;
  coreBranch: string;
  birthYear: number;
  deathYear: number;
  circa: Circa;
  avatarUrl: string;
  eraTitle: string;
  eraId: string;
  hookQuote: string;
  shortSummary: string;
};

export type ThinkerIndexItem = PhilosopherListItem & { eraSlug: string; connections: number; otherNames: string[] };

export type EraWithPhilosophers = {
  _id: string;
  title: string;
  slug: string;
  startYear: number;
  endYear: number;
  description: string;
  philosophers: {
    _id: string;
    name: string;
    slug: string;
    coreBranch: string;
    avatarUrl: string;
  }[];
};

export type QuestionPerson = { slug: string; name: string; avatarUrl: string; birthYear: number; deathYear: number; circa: Circa };
export type QuestionSide = { person: QuestionPerson; answer: string };
export type QuestionListItem = { slug: string; title: string; topic: string; summary: string; sides: QuestionSide[] };
export type FullQuestion = QuestionListItem & {
  updatedAt: string;
  opening: string[];
  stands: { answer: string; people: QuestionPerson[] }[];
  rounds: { question: string; voices: (QuestionSide & { text: string; quote: string; source: string; href: string })[] }[];
  related: { slug: string; title: string; why: string }[];
  sources: { citation: string; url: string }[];
};

export type StartHereBook = {
  title: string;
  author: string;
  thinker: { name: string; avatarUrl: string };
  href: string;
  open: string;
  why: string;
  /** Words in the whole book, and in the chapter it opens at (0 when that chapter is only part of a longer one). */
  words: number;
  chapterWords: number;
};

export type FullPhilosopher = {
  _id: string;
  name: string;
  slug: string;
  coreBranch: string;
  birthYear: number;
  deathYear: number;
  circa: Circa;
  hookQuote: string;
  shortSummary: string;
  fullBiography: string;
  avatarUrl: string;
  importantWorks: ThinkerWork[];
  sources: ThinkerSource[];
  startHere: { intro: string; books: StartHereBook[]; quick: { title: string; href: string; what: string } | null } | null;
  keyTakeaways: string[];
  eraTitle: string;
  eraSlug: string;
  eraId: string;
  mentors: PersonRef[];
  students: PersonRef[];
  /** Indirect influences on this thinker (not teachers). */
  influencedBy: PersonRef[];
  /** Thinkers this one influenced (not students). */
  influenced: PersonRef[];
  schools: { _id: string; title: string; slug: string; eraRange: string; tagline?: string }[];
  /** ISO timestamp of the last edit. */
  updatedAt: string;
  /** Wikidata item ("Q9312") and English Wikipedia article, or "" when not set. */
  wikidataId: string;
  wikipediaUrl: string;
  /** Who made the portrait and its license, or null when not recorded. */
  portraitCredit: PortraitCredit | null;
};

/** What a claim on the thinker page rests on; `href` opens the place in the in-app reader. */
export type ThinkerSource = { supports: string; citation: string; url: string; href: string };

/** What a claim on a school or path page rests on. */
export type PageSource = { supports: string; citation: string; url: string };

/** A work on the thinker page, with where it can be read: in the app (`read`) or elsewhere (`url`). */
export type ThinkerWork = {
  title: string;
  year: number;
  synopsis: string;
  excerpt: string;
  url: string;
  /** Set when the full text is stored for the in-app reader. */
  read?: { href: string; words: number; translator: string };
};

/** A book in the Library and on the home page's shelf: what the cover shows and where the reader opens it. */
export type LibraryBook = {
  slug: string;
  title: string;
  /** Who wrote it: usually the thinker it is kept under. */
  author: string;
  /** Other names of the thinker it is kept under, to search by. */
  otherNames: string[];
  year: number;
  /** Words in the author's own text (from `startPosition` on). */
  wordCount: number;
  translator: string;
  /** The work's synopsis from the thinker's list of works. */
  synopsis: string;
  /** The title of the author's era, for grouping. */
  era: string;
  startPosition: number;
  /** Each chapter's word count in reading order (index = position − 1), to show how far a reader is. */
  chapterWords: number[];
  thinker: { name: string; slug: string; avatarUrl: string };
};

/** A book in the in-app reader, with its contents (no chapter text). */

export type ReaderText = {
  slug: string;
  title: string;
  /** Who wrote it: usually the thinker it is kept under. */
  author: string;
  translator: string;
  sourceName: string;
  sourceUrl: string;
  wordCount: number;
  /** The chapter the author's own text starts at (after a translator's introduction). */
  startPosition: number;
  thinker: { name: string; slug: string; avatarUrl: string; era: string };
  /** The work on the thinker page it belongs to: its year, when known, and its synopsis. */
  year: number;
  synopsis: string;
  chapters: ReaderChapterRef[];
};

export type ReaderChapterRef = { position: number; part: string; title: string; wordCount: number };

export type ReaderChapter = ReaderChapterRef & { body: string };

export type PersonRef = {
  _id: string;
  name: string;
  slug: string;
  avatarUrl: string;
  coreBranch: string;
  birthYear?: number;
  deathYear?: number;
  circa?: Circa;
  /** How the link to the thinker whose page it is stands, when it is more than influence. */
  nature?: LinkNature;
  /** What passed between the two, in a sentence; empty until written. */
  note?: string;
};

export type LineageNode = PhilosopherNode & {
  otherNames: string[];
  eraId: string;
  eraTitle: string;
  eraSlug: string;
  eraDescription: string;
  birthYear: number;
  deathYear: number;
  circa: Circa;
  /** The picture is a portrait, not a page of the thinker's book standing in for one. */
  hasPortrait: boolean;
};

export type SchoolWithPhilosophers = {
  _id: string;
  title: string;
  slug: string;
  eraRange: string;
  startYear?: number;
  /** The tradition most of its thinkers belong to ("Western", "Chinese", "Indian"…), from their eras. */
  tradition: string;
  tagline?: string;
  networkX?: number;
  networkY?: number;
  description: string;
  coreIdeas: string[];
  /** Wikidata item and English Wikipedia article, or "" when not set. */
  wikidataId: string;
  wikipediaUrl: string;
  philosophers: SchoolMember[];
  keyThinkers: SchoolMember[];
  influencedBy: { _id: string; title: string; slug: string }[];
  influencedTo: { _id: string; title: string; slug: string }[];
};

/** A school on its own page. The map and lineage load every school at once, so sources stay out of that shape. */
export type FullSchool = SchoolWithPhilosophers & { sources: PageSource[] };

export type SchoolMember = {
  _id: string;
  name: string;
  slug: string;
  avatarUrl: string;
  coreBranch: string;
  birthYear?: number;
  deathYear?: number;
  circa?: Circa;
};

/** An era as a span of time (used for the bands and labels on the Lineage time ruler). */
export type EraBand = { _id: string; title: string; slug: string; tradition: string; startYear?: number; endYear?: number };

// ── Learning Paths ──────────────────────────────────────────────────────────

export type LearningPathStep = {
  title: string;
  description: string;
  type: "philosopher" | "school" | "reading";
  philosopher?: {
    _id: string;
    name: string;
    slug: string;
    avatarUrl: string;
    hookQuote: string;
    birthYear?: number;
    deathYear?: number;
    circa?: Circa;
  };
  school?: { _id: string; title: string; slug: string };
  readingContent?: string;
};

export type LearningPathListItem = {
  _id: string;
  title: string;
  slug: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  tags: string[];
  stepCount: number;
};

export type LearningPathFull = LearningPathListItem & {
  sources: PageSource[];
  steps: LearningPathStep[];
};

/** A path as the home map draws it (/?path=<slug>): just what the map and its path panel need. */
export type MapPathStep = {
  title: string;
  description: string;
  type: LearningPathStep["type"];
  /** The thinker or school the step is about, by id; neither for a reading. */
  philosopherId?: string;
  schoolId?: string;
  /** "René Descartes", "Rationalism" or "A short reading". */
  label: string;
  /** Where the step's own page is: the thinker, the school, or the path page for a reading. */
  href: string;
};
export type MapPath = {
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  estimatedMinutes: number;
  steps: MapPathStep[];
};

/** The tradition whose eras run the length of the site's timelines; other traditions' eras are shown beside it. */
export const MAIN_TRADITION = "Western";
