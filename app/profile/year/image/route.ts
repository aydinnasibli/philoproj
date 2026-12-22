import { auth } from "@clerk/nextjs/server";
import { ogCard } from "@/lib/og-card";
import { RateLimitError, readLimit } from "@/lib/rateLimit";
import { getYear, yearLine } from "@/lib/year";

/** The reader's year as a picture they can post. Made for them alone: nothing about it is public. */
export async function GET(req: Request) {
  const { userId } = await auth();
  if (!userId) return new Response("Unauthorized", { status: 401 });
  try {
    await readLimit(userId, "year-image");
  } catch (err) {
    if (err instanceof RateLimitError) return new Response(err.message, { status: 429 });
    throw err;
  }
  const y = await getYear(userId, Number(new URL(req.url).searchParams.get("year")) || undefined);
  const card = ogCard({
    eyebrow: `My ${y.year} in philosophy`,
    title: yearLine(y),
    subtitle: y.companion ? `The thinker I kept coming back to: ${y.companion.name}` : undefined,
  });
  card.headers.set("Cache-Control", "private, no-store");
  return card;
}
