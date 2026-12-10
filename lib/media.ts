/*
 * Uploaded files live in a PRIVATE Vercel Blob store and are served from our own
 * origin by app/media/[...path]/route.ts — the same pattern as the xdigitale project.
 * The database stores the /media/<pathname> URL, never a Blob URL.
 */

export const MEDIA_PREFIX = "/media/";
export const PORTRAIT_FOLDER = "portraits";

/** A stored portrait URL: /media/portraits/<safe file name>. */
export const PORTRAIT_URL_RE = /^\/media\/portraits\/[A-Za-z0-9._-]+$/;

/** Where the browser loads a stored blob from. */
export function mediaUrl(blobPathname: string): string {
  return MEDIA_PREFIX + blobPathname;
}

/** The Blob pathname behind a /media/ URL, or null for anything else. */
export function mediaPathname(url: string): string | null {
  return url.startsWith(MEDIA_PREFIX) ? url.slice(MEDIA_PREFIX.length) : null;
}
