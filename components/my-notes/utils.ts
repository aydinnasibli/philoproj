import type { Note } from "./types";
import { wc } from "@/lib/utils";

export const BUILT_IN_TAGS = ["Reflection", "Question", "Insight", "Quote", "Dialogue", "Reading", "Personal"];

const PROMPTS = [
  "What are you thinking about right now?",
  "What question has been following you today?",
  "What did you observe that made you pause?",
  "A thought you haven't written down yet…",
  "What would you tell your future self?",
  "What are you uncertain about?",
  "What assumption did you question today?",
  "If Socrates asked you one question right now…",
];

export const getPrompt = () => PROMPTS[Math.floor(Date.now() / 86400000) % PROMPTS.length];

export const genId = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

/** The fields sent to updateNote. */
export const notePayload = (n: Note) => ({
  title: n.title,
  body: n.body,
  tags: n.tags,
  links: n.links,
  marginalia: n.marginalia,
  thinker: n.thinker,
  path: n.path,
  pinned: n.pinned,
  wordCount: wc(n.body),
});

/** Pinned first, then newest. */
export const byPinThenNewest = (a: Note, b: Note) => Number(b.pinned) - Number(a.pinned) || b.createdAt - a.createdAt;

/** The note's text without its markup, for previews and search. */
export const plain = (s: string) =>
  s.replace(/\[\[(.+?)\]\]/g, "$1").replace(/[*>#]/g, "").replace(/\s+/g, " ").trim();

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const dayMonth = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};
export const fullDate = (t: number) => `${dayMonth(t)} ${new Date(t).getFullYear()}`;

export const timeAgo = (t: number) => {
  const d = Math.floor((Date.now() - t) / 86400000);
  if (d <= 0) return "today";
  if (d === 1) return "yesterday";
  if (d < 7) return `${d} days ago`;
  if (d < 14) return "a week ago";
  if (d < 30) return `${Math.floor(d / 7)} weeks ago`;
  if (d < 60) return "a month ago";
  return `${Math.floor(d / 30)} months ago`;
};

export const plural = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
export { wc };
