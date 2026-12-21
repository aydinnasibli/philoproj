import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { headers } from "next/headers";
import { captureServerError } from "@/lib/posthog-server";

const redis = Redis.fromEnv();
const cache = new Map();
const limiters = new Map<string, Ratelimit>();

function getLimiter(maxRequests: number, windowSeconds: number): Ratelimit {
  const key = `${maxRequests}:${windowSeconds}`;
  let rl = limiters.get(key);
  if (!rl) {
    rl = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSeconds} s`),
      ephemeralCache: cache,
      // A slow Upstash answers "allowed" with reason "timeout" instead of hanging the caller;
      // checkRateLimit treats that as an outage (see failOpen).
      timeout: 1500,
    });
    limiters.set(key, rl);
  }
  return rl;
}

/** Thrown when a limit is reached. `message` is safe to show to the visitor. */
export class RateLimitError extends Error {
  constructor(message: string, readonly reset: number) {
    super(message);
    this.name = "RateLimitError";
  }
}

export const MINUTE = 60;
export const HOUR = 3600;
export const DAY = 86_400;

/**
 * Checks a sliding-window rate limit and throws RateLimitError when it is reached.
 *
 * @param opts.failOpen When the limiter is unavailable (Upstash down, an error, or too slow to answer),
 *   allow the request instead of failing. Use it for cheap, core-UX paths so an outage doesn't break the
 *   visitor's own actions. Leave it off (default) for expensive paths, such as OpenAI calls, which must
 *   fail closed when limits can't be enforced.
 * @param opts.message What to tell the visitor when the limit is reached.
 */
export async function checkRateLimit(
  identifier: string,
  maxRequests: number,
  windowSeconds: number,
  opts: { failOpen?: boolean; message?: string } = {},
): Promise<{ remaining: number; reset: number }> {
  let result: Awaited<ReturnType<Ratelimit["limit"]>>;
  try {
    result = await getLimiter(maxRequests, windowSeconds).limit(identifier);
    if (result.reason === "timeout") throw new Error("Upstash rate limit timed out");
  } catch (err) {
    await captureServerError(err, { context: "rateLimit unavailable", identifier });
    if (opts.failOpen) return { remaining: maxRequests, reset: Date.now() + windowSeconds * 1000 };
    throw err;
  }

  if (!result.success) {
    throw new RateLimitError(opts.message ?? "Too many requests. Please slow down.", result.reset);
  }
  return { remaining: result.remaining, reset: result.reset };
}

/** The visitor's IP address, as Vercel's edge sets it. "" outside Vercel (local dev). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
}

/** For reads (lists, progress): generous, never blocks a real reader, and stops scripted hammering. */
export function readLimit(userId: string, action: string) {
  return checkRateLimit(`${userId}:read:${action}`, 120, MINUTE, { failOpen: true });
}
