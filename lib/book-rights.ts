/*
 * Where a book in the reader may be opened. Every book is in the public domain in the United States
 * (first published there before 1931, or its copyright was not renewed). Most other countries count from the death of the last
 * person who wrote part of it: author, translator, or whoever wrote an introduction we include.
 *
 * Kept in code rather than the database because proxy.ts checks it before any cached page is served.
 */

/**
 * Books by the death year of the last contributor, when that was in 1926 or later; null when the year is
 * not known, which is treated as still protected. A new book with such a contributor must be added here.
 */
const LAST_CONTRIBUTOR_DIED: Record<string, number | null> = {
  // Bertrand Russell
  "analysis-of-mind": 1970,
  "mysticism-and-logic": 1970,
  "on-denoting": 1970,
  "our-knowledge-of-the-external-world": 1970,
  "political-ideals": 1970,
  "problems-of-philosophy": 1970,
  "proposed-roads-to-freedom": 1970,
  "why-men-fight": 1970,
  // W. E. B. Du Bois
  "conservation-of-races": 1963,
  darkwater: 1963,
  "souls-of-black-folk": 1963,
  "suppression-of-the-african-slave-trade": 1963,
  // G. E. Moore, B. R. Ambedkar
  "principia-ethica": 1958,
  "refutation-of-idealism": 1958,
  "castes-in-india": 1956,
  // John Dewey, A. N. Whitehead, M. K. Gandhi, Rabindranath Tagore
  "democracy-and-education": 1952,
  "how-we-think": 1952,
  "human-nature-and-conduct": 1952,
  "reconstruction-in-philosophy": 1952,
  "school-and-society": 1952,
  "concept-of-nature": 1947,
  "science-and-the-modern-world": 1947,
  "indian-home-rule": 1948,
  "creative-unity": 1941,
  gitanjali: 1941,
  nationalism: 1941,
  sadhana: 1941,
  // Translators and editors, named after each book
  selections: 1972, // L. M. Hollander
  "ecce-homo": 1971, // A. M. Ludovici
  "twilight-of-the-idols": 1971, // A. M. Ludovici
  "critique-of-political-economy": 1966, // N. I. Stone
  pensees: 1965, // T. S. Eliot's introduction
  categories: 1964, // E. M. Edghill
  "discourse-on-inequality": 1959, // G. D. H. Cole
  "discourse-on-political-economy": 1959,
  "discourse-on-the-arts-and-sciences": 1959,
  "social-contract": 1959,
  emile: 1958, // Barbara Foxley
  "the-antichrist": 1956, // H. L. Mencken
  "on-toleration": 1955, // Joseph McCabe
  "creative-evolution": 1953, // Arthur Mitchell
  "genealogy-of-morals": 1950, // H. B. Samuel
  "on-duties": 1949, // Walter Miller
  "chance-love-and-logic": 1952, // M. R. Cohen's introduction, John Dewey's essay
  "on-the-nature-of-things": 1944, // W. E. Leonard
  "historia-calamitatum": 1939, // H. A. Bellows
  zhuangzi: 1935, // H. A. Giles
  "birth-of-tragedy": null, // W. A. Haussmann
  "beyond-good-and-evil": 1934, // Helen Zimmern
  "on-beauty": 1934, // Stephen MacKenna
  "on-the-good-or-the-one": 1934,
  "letter-to-herodotus": 1929, // R. D. Hicks
  "letter-to-menoeceus": 1929,
  "critique-of-judgement": 1927, // J. H. Bernard
  "the-prince": 1927, // W. K. Marriott
  "world-as-will-and-idea": 1928, // R. B. Haldane
  "art-of-controversy": 1928, // T. B. Saunders
  "art-of-literature": 1928,
  "counsels-and-maxims": 1928,
  "on-human-nature": 1928,
  "religion-a-dialogue": 1928,
  "studies-in-pessimism": 1928,
  "wisdom-of-life": 1928,
  // Translated around or after 1900 by someone whose death year we could not establish
  "time-and-free-will": null, // F. L. Pogson
  laughter: null, // Fred Rothwell
  "perpetual-peace": null, // M. Campbell Smith
  "philosophical-dictionary": null, // H. I. Woolf
  "philosophy-and-theology-of-averroes": null, // Mohammad Jamil-ur-Rehman
  "origin-of-the-knowledge-of-right-and-wrong": null, // Cecil Hague
  "human-all-too-human": null, // Alexander Harvey
  "introduction-to-the-philosophy-of-fine-art": null, // F. P. B. Osmaston
  "on-the-admission-of-women": null, // Alice Drysdale Vickery
  candide: null, // Philip Littell's introduction
};

/** Years of protection after death. Countries with less than 70 are held to 70 too, to stay on the safe side. */
const TERM = 70;
const LONGER_TERMS: Record<string, number> = { MX: 100, ES: 80, CO: 80 };

/** Whether a book may be shown in a country (ISO code). Unknown countries, such as local development, are let through. */
export function canRead(bookSlug: string, country: string | null, year = new Date().getUTCFullYear()): boolean {
  if (!country || country === "US" || !(bookSlug in LAST_CONTRIBUTOR_DIED)) return true;
  const died = LAST_CONTRIBUTOR_DIED[bookSlug];
  // Protection runs to the end of the last year.
  return died != null && year > died + (LONGER_TERMS[country] ?? TERM);
}

/** The book in a reader address (/philosophers/<thinker>/read/<book>/…), or null. */
export const bookInPath = (pathname: string) => /^\/philosophers\/[^/]+\/read\/([^/]+)/.exec(pathname)?.[1] ?? null;
