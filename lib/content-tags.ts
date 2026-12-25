/**
 * Cache tags for public content. Read queries in `lib/content.ts` tag their
 * results with these; admin mutations call `updateTag(...)` with the same tags
 * so edits show up on the site immediately.
 */
export const CONTENT_TAGS = {
  eras: "content:eras",
  philosophers: "content:philosophers",
  schools: "content:schools",
  paths: "content:paths",
  questions: "content:questions",
} as const;

export type ContentTag = (typeof CONTENT_TAGS)[keyof typeof CONTENT_TAGS];

/**
 * With Cache Components, `generateStaticParams` must return at least one param.
 * When a table is still empty we return this slug; the page then calls notFound().
 */
export const PLACEHOLDER_SLUG = "__placeholder__";
