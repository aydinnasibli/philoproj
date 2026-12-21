import type { EraInput, PathInput, PhilosopherInput, SchoolInput } from "@/lib/admin/schemas";

/* Blank values for the "new item" forms. Kept outside the client components so server pages can import them. */

export const EMPTY_PHILOSOPHER: PhilosopherInput = {
  id: null,
  status: "draft",
  name: "",
  slug: "",
  eraId: null,
  birthYear: null,
  deathYear: null,
  hookQuote: "",
  coreBranch: "",
  networkX: 50,
  networkY: 50,
  shortSummary: "",
  fullBiography: "",
  avatarUrl: "",
  wikidataId: "",
  wikipediaUrl: "",
  importantWorks: [],
  keyTakeaways: [],
  mentors: [],
  students: [],
  influencedBy: [],
  influenced: [],
};

export const EMPTY_ERA: EraInput = { id: null, title: "", slug: "", tradition: "Western", startYear: null, endYear: null, description: "" };

export const EMPTY_SCHOOL: SchoolInput = {
  id: null,
  status: "draft",
  title: "",
  slug: "",
  eraRange: "",
  startYear: null,
  tagline: "",
  networkX: null,
  networkY: null,
  description: "",
  coreIdeas: [],
  wikidataId: "",
  wikipediaUrl: "",
  members: [],
  influencedBy: [],
  influencedTo: [],
};

export const EMPTY_PATH: PathInput = {
  id: null,
  status: "draft",
  title: "",
  slug: "",
  description: "",
  difficulty: "beginner",
  estimatedMinutes: 0,
  tags: [],
  steps: [],
};
