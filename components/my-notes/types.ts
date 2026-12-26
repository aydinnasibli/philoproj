import type { MarginaliaData, NoteData } from "@/app/my-notes/actions";

export type Note = NoteData;
export type Marginalium = MarginaliaData;

/** What the notes pages need to know about a thinker a note can be filed under. */
export type NoteThinker = {
  slug: string;
  name: string;
  /** The short form used in buttons: "Kant", "de Beauvoir". */
  call: string;
  years: string;
  avatarUrl: string;
  quote: string;
};

/** A learning path a note can belong to, with the first of its thinkers who has a portrait. */
export type NotePath = { slug: string; title: string; stations: number; avatarUrl: string };
