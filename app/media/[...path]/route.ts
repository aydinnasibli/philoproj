import { get } from "@vercel/blob";
import { PORTRAIT_FOLDER } from "@/lib/media";
import { captureServerError } from "@/lib/posthog-server";

/**
 * Serves public site images (portraits) from the private Blob store:
 *   /media/portraits/<file>  → anyone; cached for a year (file names carry a random suffix)
 * Anything else gets a 404. Only image types are served; nothing can run script on this origin.
 */

const SAFE_PART = /^[A-Za-z0-9._-]+$/;
const PUBLIC_FOLDERS = new Set([PORTRAIT_FOLDER]);
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"]);

const notFound = () => new Response("Not found", { status: 404 });

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;
  if (segments.length < 2 || !segments.every((s) => SAFE_PART.test(s) && s !== "." && s !== "..")) return notFound();
  if (!PUBLIC_FOLDERS.has(segments[0])) return notFound();
  const pathname = segments.join("/");

  try {
    const result = await get(pathname, {
      access: "private",
      ifNoneMatch: request.headers.get("if-none-match") ?? undefined,
    });
    if (!result) return notFound();

    const headers = new Headers({
      ETag: result.blob.etag,
      "Cache-Control": "public, max-age=31536000, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000",
      "X-Content-Type-Options": "nosniff",
    });
    if (result.statusCode === 304) return new Response(null, { status: 304, headers });

    const type = result.blob.contentType.split(";")[0].trim().toLowerCase();
    if (!IMAGE_TYPES.has(type)) return notFound();
    headers.set("Content-Type", type);
    headers.set("Content-Length", String(result.blob.size));
    return new Response(result.stream, { status: 200, headers });
  } catch (err) {
    await captureServerError(err, { route: "media", pathname });
    return new Response("Could not load file", { status: 502 });
  }
}
