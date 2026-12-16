import type { BookRules } from "./parse";

/*
 * The public-domain books imported into the reader. Each names its thinker and the work it belongs to
 * on the thinker page (by title, as it appears there), the Project Gutenberg ebook(s) it comes from,
 * and the rules for cutting it into chapters (see parse.ts). To add a book, add an entry and run
 * `npm run texts:import -- <slug>`.
 */

export type Book = {
  /** The thinker's slug. */
  philosopher: string;
  /** URL slug under /philosophers/<thinker>/read/. */
  slug: string;
  /** The work on the thinker page this text belongs to. Created if the thinker has no work by that title. */
  work: string;
  title: string;
  translator: string;
  /** Gutenberg ebook numbers, read in order (a book in two volumes has two). */
  gutenberg: number[];
  rules: BookRules;
};

export const BOOKS: Book[] = [
  {
    philosopher: "socrates",
    slug: "apology",
    work: "Apology (by Plato)",
    title: "Apology",
    translator: "Benjamin Jowett",
    gutenberg: [1656],
    rules: { start: /^INTRODUCTION\.$/, chapter: /^(INTRODUCTION\.|APOLOGY)$/, front: /^Introduction$/ },
  },
  {
    philosopher: "plato",
    slug: "republic",
    work: "Republic",
    title: "The Republic",
    translator: "Benjamin Jowett",
    gutenberg: [1497],
    rules: {
      start: /^INTRODUCTION AND ANALYSIS\.$/,
      startAt: 2,
      chapter: /^(INTRODUCTION AND ANALYSIS\.|BOOK [IVX]+\.)$/,
      front: /^Introduction and Analysis/,
      drop: [/^THE REPUBLIC\.$/],
    },
  },
  {
    philosopher: "aristotle",
    slug: "nicomachean-ethics",
    work: "Nicomachean Ethics",
    title: "The Nicomachean Ethics",
    translator: "D. P. Chase",
    gutenberg: [8438],
    rules: {
      start: /^INTRODUCTION$/,
      startAt: 2,
      chapter: /^(INTRODUCTION|BOOK [IVX]+)$/,
      heading: /^Chapter [IVXL]+\.$/,
      front: /^Introduction$/,
      repeatsAreNotes: true,
      drop: [/^ARISTOTLE’S ETHICS$/],
    },
  },
  {
    philosopher: "epictetus",
    slug: "enchiridion",
    work: "Enchiridion",
    title: "The Enchiridion",
    translator: "Thomas W. Higginson",
    gutenberg: [45109],
    rules: {
      start: /^THE ENCHIRIDION$/,
      end: /^The Library of Liberal Arts$/,
      chapter: /^THE ENCHIRIDION$/,
      heading: /^[IVXL]+(\[\d+\])?$/,
    },
  },
  {
    philosopher: "marcus-aurelius",
    slug: "meditations",
    work: "Meditations",
    title: "Meditations",
    translator: "Meric Casaubon",
    gutenberg: [2680],
    rules: {
      start: /^INTRODUCTION$/,
      startAt: 2,
      end: /^GLOSSARY$/,
      chapter: /^(INTRODUCTION|THE [A-Z]+ BOOK|APPENDIX|NOTES)$/,
      front: /^Introduction$/,
      drop: [/^MARCUS AURELIUS ANTONINUS THE ROMAN EMPEROR$/, /^HIS FIRST BOOK$/],
    },
  },
  {
    philosopher: "augustine",
    slug: "confessions",
    work: "Confessions",
    title: "The Confessions",
    translator: "Edward Bouverie Pusey",
    gutenberg: [3296],
    rules: { start: /^BOOK I$/, chapter: /^BOOK [IVX]+$/ },
  },
  {
    philosopher: "descartes",
    slug: "discourse-on-the-method",
    work: "Discourse on the Method",
    title: "Discourse on the Method",
    translator: "John Veitch",
    gutenberg: [59],
    rules: { start: /^PREFATORY NOTE BY THE AUTHOR$/, chapter: /^(PREFATORY NOTE BY THE AUTHOR|PART [IVX]+)$/ },
  },
  {
    philosopher: "spinoza",
    slug: "ethics",
    work: "Ethics",
    title: "Ethics",
    translator: "R. H. M. Elwes",
    gutenberg: [3800],
    rules: {
      start: /^PART I\. CONCERNING GOD\.$/,
      chapter: /^PART [IVX]+[.:]/i,
      subtitles: true,
      heading: /^(DEFINITIONS?|AXIOMS?|PROPOSITIONS|POSTULATES?|PREFACE|APPENDIX|GENERAL DEFINITION OF THE EMOTIONS|DEFINITIONS OF THE EMOTIONS)[.:]?$/,
    },
  },
  {
    philosopher: "locke",
    slug: "essay-concerning-human-understanding",
    work: "An Essay Concerning Human Understanding",
    title: "An Essay Concerning Human Understanding",
    translator: "",
    gutenberg: [10615, 10616],
    rules: {
      start: /^THE EPISTLE TO THE READER$/,
      startAt: 2,
      continueAt: [/^BOOK III$/],
      subtitles: true,
      chapter: /^(THE EPISTLE TO THE READER|CHAPTER [IVXL]+\.?( .*)?)$/,
      part: /^BOOK [IVX]+\b/,
      rename: [[/ Synopsis of the Fourth Book$/, ""]],
      drop: [/^READER,$/, /^ESSAY CONCERNING HUMANE UNDERSTANDING\.$/, /^END OF VOLUME I$/],
    },
  },
  {
    philosopher: "hume",
    slug: "enquiry-concerning-human-understanding",
    work: "An Enquiry Concerning Human Understanding",
    title: "An Enquiry Concerning Human Understanding",
    translator: "",
    gutenberg: [9662],
    rules: {
      start: /^SECTION I\.$/,
      end: /^INDEX$/,
      chapter: /^SECTION [IVX]+\.$/,
      subtitles: true,
      heading: /^PART [IVX]+\.$/,
    },
  },
  {
    philosopher: "kant",
    slug: "critique-of-pure-reason",
    work: "Critique of Pure Reason",
    title: "The Critique of Pure Reason",
    translator: "J. M. D. Meiklejohn",
    gutenberg: [4280],
    rules: {
      start: /^PREFACE TO THE FIRST EDITION 1781$/,
      chapter: /^(PREFACE TO THE (FIRST|SECOND) EDITION \d+|INTRODUCTION\.|SECTION [IVX]+\. Of (Space|Time)\.|Chapter [IVX]+\b.*|Section [IVX]+\b.*|APPENDIX)$/,
      insert: [{ at: /^I\. Of the difference between Pure and Empirical Knowledge$/, title: "Introduction" }],
      part: /^(I\. TRANSCENDENTAL DOCTRINE OF ELEMENTS\.|FIRST PART\. TRANSCENDENTAL ÆSTHETIC\.|FIRST DIVISION\..*|BOOK I+\..*|SECOND DIVISION—TRANSCENDENTAL LOGIC|TRANSCENDENTAL DIALECTIC—BOOK I+—.*|II\. Transcendental Doctrine of Method)$/,
      heading: /^(§ ?[IVX\d]+\b.*|[IVX]+\. (Of|The|Solution)\b.*|[A-C]\. [A-Z ]+\.)$/,
      capsHeadings: true,
      drop: [/^TRANSCENDENTAL DOCTRINE OF THE FACULTY OF JUDGEMENT OR, ANALYTIC OF PRINCIPLES$/, /^SYSTEM OF THE PRINCIPLES OF THE PURE UNDERSTANDING$/],
    },
  },
  {
    philosopher: "wollstonecraft",
    slug: "vindication-of-the-rights-of-woman",
    work: "A Vindication of the Rights of Woman",
    title: "A Vindication of the Rights of Woman",
    translator: "",
    gutenberg: [3420],
    rules: {
      start: /^TO$/,
      chapter: /^(INTRODUCTION\.|CHAPTER \d+\.)$/,
      insert: [{ at: /^TO$/, title: "Dedication" }],
      subtitles: true,
      heading: /^SECTION \d+\.\d+\.$/,
      drop: [/^VINDICATION OF THE RIGHTS OF WOMAN\.$/],
    },
  },
  {
    philosopher: "nietzsche",
    slug: "thus-spake-zarathustra",
    work: "Thus Spoke Zarathustra",
    title: "Thus Spake Zarathustra",
    translator: "Thomas Common",
    gutenberg: [1998],
    rules: {
      start: /^INTRODUCTION BY MRS FORSTER-NIETZSCHE\.$/,
      startAt: 2,
      chapter: /^(INTRODUCTION BY MRS FORSTER-NIETZSCHE\.|ZARATHUSTRA’S PROLOGUE\.|[IVXLC]+\. .+|APPENDIX\.?)$/,
      part: /^(FIRST PART\. ZARATHUSTRA’S DISCOURSES\.|THUS SPAKE ZARATHUSTRA\. SECOND PART\.|THIRD PART\.|FOURTH AND LAST PART\.)$/,
      front: /^Introduction/,
      back: /^Appendix/,
      rename: [[/^Appendix$/, "Appendix: Notes by Anthony M. Ludovici"], [/Forster-nietzsche/, "Forster-Nietzsche"], [/^Thus Spake Zarathustra\. /, ""]],
      drop: [/^THUS SPAKE ZARATHUSTRA\.$/, /^ZARATHUSTRA’S DISCOURSES\.$/],
    },
  },
  {
    philosopher: "nietzsche",
    slug: "beyond-good-and-evil",
    work: "Beyond Good and Evil",
    title: "Beyond Good and Evil",
    translator: "Helen Zimmern",
    gutenberg: [4363],
    rules: {
      start: /^PREFACE$/,
      chapter: /^(PREFACE|CHAPTER [IVX]+\. .+|FROM THE HEIGHTS)$/,
      startAt: 2,
    },
  },
  {
    philosopher: "russell",
    slug: "problems-of-philosophy",
    work: "The Problems of Philosophy",
    title: "The Problems of Philosophy",
    translator: "",
    gutenberg: [5827],
    rules: { start: /^PREFACE$/, chapter: /^(PREFACE|CHAPTER [IVX]+\. .+|BIBLIOGRAPHICAL NOTE)$/ },
  },
];
