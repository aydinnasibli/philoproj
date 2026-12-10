import "server-only";
import { get } from "@vercel/blob";
import { mediaPathname } from "@/lib/media";

/**
 * Portraits live in a private Blob store behind /media/…, which next/og can't fetch by relative URL.
 * Reads the file directly and returns it as a data URL; other (absolute) URLs pass through.
 */
export async function inlineMediaUrl(url: string): Promise<string> {
  const pathname = mediaPathname(url);
  if (!pathname) return url;
  try {
    const result = await get(pathname, { access: "private" });
    if (!result || result.statusCode !== 200) return "";
    const bytes = Buffer.from(await new Response(result.stream).arrayBuffer());
    return `data:${result.blob.contentType};base64,${bytes.toString("base64")}`;
  } catch {
    return "";
  }
}
