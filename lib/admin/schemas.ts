import { z } from "zod";
import { PORTRAIT_URL_RE } from "@/lib/media";

/* Shared by the admin forms (client) and admin actions (server). */

export const STATUSES = ["draft", "published"] as const;
export const STRENGTHS = ["strong", "medium", "weak"] as const;
export const DIFFICULTIES = ["beginner", "intermediate", "advanced"] as const;
export const STEP_TYPES = ["philosopher", "school", "reading"] as const;

const slug = z
  .string()
  .trim()
  .min(1, "Slug is required")
  .max(120, "Slug is too long")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug can only contain lowercase letters, numbers and single dashes");

const year = z.number().int("Years must be whole numbers").min(-5000).max(3000).nullable();
const id = z.uuid();
const text = (max: number) => z.string().max(max, `Must be at most ${max} characters`);
const required = (label: string, max: number) => z.string().trim().min(1, `${label} is required`).max(max);

const blobUrl = z
  .string()
  .max(1000)
  .refine((v) => v === "" || PORTRAIT_URL_RE.test(v), "Images must be uploaded with the upload button");

const httpUrl = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "Links must start with http:// or https://");

const wikidataId = z
  .string()
  .trim()
  .refine((v) => v === "" || /^Q[1-9]\d*$/.test(v), "A Wikidata id looks like Q9312");
const wikipediaUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/en\.wikipedia\.org\/wiki\/\S+$/.test(v), "Use an English Wikipedia link (https://en.wikipedia.org/wiki/…)");

const linkList = z.array(z.object({ id, strength: z.enum(STRENGTHS) })).max(200);

/* ── Era ── */

export const eraInput = z.object({
  id: id.nullable(),
  title: required("Title", 200),
  slug,
  tradition: required("Tradition", 100),
  startYear: year,
  endYear: year,
  description: text(5000),
});
export type EraInput = z.infer<typeof eraInput>;

/* ── Philosopher ── */

export const philosopherInput = z.object({
  id: id.nullable(),
  status: z.enum(STATUSES),
  name: required("Name", 200),
  slug,
  eraId: id.nullable(),
  birthYear: year,
  deathYear: year,
  hookQuote: text(500),
  coreBranch: text(100),
  networkX: z.number().min(0).max(100),
  networkY: z.number().min(0).max(100),
  shortSummary: text(2000),
  fullBiography: text(50_000),
  avatarUrl: blobUrl,
  wikidataId,
  wikipediaUrl,
  importantWorks: z
    .array(
      z.object({
        title: required("Work title", 300),
        year: z.number().int().min(-5000).max(3000),
        synopsis: text(5000),
        /** A short passage shown with the work. */
        excerpt: text(5000),
        /** Where a free copy can be read elsewhere. */
        url: httpUrl,
        /** The slug of a book (content/books/) to read in the app; empty for none. */
        text: z.string().max(120).regex(/^([a-z0-9]+(-[a-z0-9]+)*)?$/, "Choose a text from the list"),
      }),
    )
    .max(50),
  keyTakeaways: z.array(required("Takeaway", 500)).max(30),
  /** Teachers of this thinker. */
  mentors: linkList,
  /** People this thinker taught. */
  students: linkList,
  /** Thinkers who influenced this one (no direct teaching). */
  influencedBy: linkList,
  /** Thinkers this one influenced (no direct teaching). */
  influenced: linkList,
});
export type PhilosopherInput = z.infer<typeof philosopherInput>;

/* ── School ── */

export const schoolInput = z.object({
  id: id.nullable(),
  status: z.enum(STATUSES),
  title: required("Title", 200),
  slug,
  eraRange: text(100),
  startYear: year,
  tagline: text(200),
  networkX: z.number().min(0).max(100).nullable(),
  networkY: z.number().min(0).max(100).nullable(),
  description: text(20_000),
  coreIdeas: z.array(required("Core idea", 500)).max(30),
  wikidataId,
  wikipediaUrl,
  members: z.array(z.object({ philosopherId: id, isKeyThinker: z.boolean() })).max(200),
  influencedBy: z.array(id).max(100),
  influencedTo: z.array(id).max(100),
});
export type SchoolInput = z.infer<typeof schoolInput>;

/* ── Learning path ── */

export const pathStepInput = z
  .object({
    id: id.nullable(),
    title: required("Step title", 300),
    description: text(5000),
    type: z.enum(STEP_TYPES),
    philosopherId: id.nullable(),
    schoolId: id.nullable(),
    readingContent: text(50_000),
  })
  .superRefine((s, ctx) => {
    if (s.type === "philosopher" && !s.philosopherId) {
      ctx.addIssue({ code: "custom", message: `Step "${s.title}": choose a thinker` });
    }
    if (s.type === "school" && !s.schoolId) {
      ctx.addIssue({ code: "custom", message: `Step "${s.title}": choose a school` });
    }
  });

export const pathInput = z.object({
  id: id.nullable(),
  status: z.enum(STATUSES),
  title: required("Title", 300),
  slug,
  description: required("Description", 5000),
  difficulty: z.enum(DIFFICULTIES),
  estimatedMinutes: z.number().int().min(0).max(10_000),
  tags: z.array(required("Tag", 50)).max(20),
  steps: z.array(pathStepInput).max(100),
});
export type PathInput = z.infer<typeof pathInput>;
export type PathStepInput = z.infer<typeof pathStepInput>;

/* ── Helpers ── */

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}
