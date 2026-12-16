/*
 * Mock data for testing every page.
 *
 *   npm run db:seed -- --yes                       content only (replaces all content)
 *   npm run db:seed -- --yes --user you@mail.com   + notes, dialogues, progress for that Clerk user
 *   npm run db:seed -- --yes --no-portraits        skip downloading/uploading portraits
 *   npm run db:seed -- --yes --user-only --user you@mail.com   only (re)create that user's data
 *   npm run db:seed:clear -- --yes [--user …]      wipe all content (and that user's data)
 *
 * Content = eras, thinkers, connections, schools, learning paths (+ their portraits in Blob).
 * It is fully replaced on every run. Run `npm run db:migrate` first.
 * Replacing the thinkers also deletes the reader's books: run `npm run texts:import` afterwards.
 */

import { neon } from "@neondatabase/serverless";
import { del, put } from "@vercel/blob";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, inArray, isNotNull } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import * as t from "../schema";
import { mergeSources } from "../texts/works";
import { mediaPathname, mediaUrl, PORTRAIT_FOLDER } from "../../lib/media";
import {
  CONVERSATIONS,
  ERAS,
  INFLUENCES,
  MENTORSHIPS,
  NOTES,
  PATHS,
  SCHOOL_LINKS,
  SCHOOLS,
  THINKERS,
} from "./data";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Rely on the shell environment.
}

const args = process.argv.slice(2);
const has = (name: string) => args.includes(name);
const option = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

const CLEAR_ONLY = has("--clear-only");
const CONFIRMED = has("--yes");
const SKIP_PORTRAITS = has("--no-portraits");
const USER_ONLY = has("--user-only");
const USER_EMAIL = option("--user");

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("DATABASE_URL is not set (.env.local).");
  process.exit(1);
}
const db = drizzle({ client: neon(DATABASE_URL), schema: t, casing: "snake_case" });
type Db = typeof db;

const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const WIKI_HEADERS = { "User-Agent": "PhiloprojSeed/1.0 (mock-data seeding script)" };

/* ── Helpers ──────────────────────────────────────────────────────────── */

async function runBatch(queries: BatchItem<"pg">[]) {
  const [first, ...rest] = queries;
  if (first) await db.batch([first, ...rest]);
}

function id() {
  return crypto.randomUUID();
}

function daysAgo(days: number, offsetMinutes = 0) {
  return new Date(Date.now() - days * 86_400_000 - offsetMinutes * 60_000);
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

/* ── Clerk ────────────────────────────────────────────────────────────── */

type ClerkUser = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  image_url: string;
  primary_email_address_id: string | null;
  email_addresses: { id: string; email_address: string }[];
};

async function findClerkUser(email: string): Promise<ClerkUser | null> {
  const key = process.env.CLERK_SECRET_KEY;
  if (!key) throw new Error("CLERK_SECRET_KEY is not set (.env.local).");
  const res = await fetch(`https://api.clerk.com/v1/users?email_address=${encodeURIComponent(email)}&limit=1`, {
    headers: { Authorization: `Bearer ${key}` },
  });
  if (!res.ok) throw new Error(`Clerk API ${res.status}: ${await res.text()}`);
  const users = (await res.json()) as ClerkUser[];
  return users[0] ?? null;
}

/* ── Wipe ─────────────────────────────────────────────────────────────── */

async function clearContent(database: Db) {
  const avatars = await database
    .select({ url: t.philosophers.avatarUrl })
    .from(t.philosophers)
    .where(isNotNull(t.philosophers.avatarUrl));
  const blobUrls = avatars.map((a) => mediaPathname(a.url)).filter((p): p is string => !!p);

  // Order matters only for readability: every child table cascades.
  await runBatch([
    database.delete(t.learningPaths), // steps + step/path completions cascade
    database.delete(t.schools), // members + school links cascade
    database.delete(t.philosophers), // links, memberships, views cascade
    database.delete(t.eras),
  ]);

  if (blobUrls.length && BLOB_TOKEN) {
    try {
      await del(blobUrls, { token: BLOB_TOKEN });
    } catch (err) {
      console.warn("  ! Could not delete old portraits from Blob:", (err as Error).message);
    }
  }
  console.log(`✓ Cleared content (and ${blobUrls.length} old portraits)`);
}

async function clearUserData(database: Db, userId: string) {
  await runBatch([
    database.delete(t.notes).where(eq(t.notes.userId, userId)),
    database.delete(t.userPrefs).where(eq(t.userPrefs.userId, userId)),
    database.delete(t.conversations).where(eq(t.conversations.userId, userId)),
    database.delete(t.philosopherViews).where(eq(t.philosopherViews.userId, userId)),
    database.delete(t.pathStepCompletions).where(eq(t.pathStepCompletions.userId, userId)),
    database.delete(t.pathCompletions).where(eq(t.pathCompletions.userId, userId)),
  ]);
  console.log("✓ Cleared your notes, dialogues and progress");
}

/* ── Content ──────────────────────────────────────────────────────────── */

async function seedContent() {
  const eraIds = new Map(ERAS.map((e) => [e.slug, id()]));
  const thinkerIds = new Map(THINKERS.map((p) => [p.slug, id()]));
  const schoolIds = new Map(SCHOOLS.map((s) => [s.slug, id()]));
  const need = (map: Map<string, string>, slug: string) => {
    const v = map.get(slug);
    if (!v) throw new Error(`Unknown slug in seed data: ${slug}`);
    return v;
  };

  // Network graph positions: oldest on the left, spread vertically so labels don't collide.
  const NET_Y = [30, 58, 78, 44, 66, 20, 52, 84, 36, 70];
  const byBirth = [...THINKERS].sort((a, b) => a.birthYear - b.birthYear);
  const netPos = new Map(
    byBirth.map((p, i) => [p.slug, { x: 6 + (i * 88) / (byBirth.length - 1), y: NET_Y[i % NET_Y.length] }]),
  );

  // Lineage canvas positions (the canvas is 2.8× the screen width): chronological, staggered.
  const LIN_Y = [34, 60, 46, 72, 28, 56];
  const byStart = [...SCHOOLS].sort((a, b) => a.startYear - b.startYear);
  const linPos = new Map(
    byStart.map((s, i) => [s.slug, { x: 3 + (i * 94) / (byStart.length - 1), y: LIN_Y[i % LIN_Y.length] }]),
  );

  const pathRows = PATHS.map((p) => ({ ...p, id: id() }));

  await runBatch([
    db.insert(t.eras).values(
      ERAS.map((e) => ({
        id: need(eraIds, e.slug),
        title: e.title,
        slug: e.slug,
        startYear: e.startYear,
        endYear: e.endYear,
        description: e.description,
      })),
    ),
    db.insert(t.philosophers).values(
      THINKERS.map((p) => ({
        id: need(thinkerIds, p.slug),
        status: p.draft ? ("draft" as const) : ("published" as const),
        name: p.name,
        slug: p.slug,
        eraId: need(eraIds, p.era),
        birthYear: p.birthYear,
        deathYear: p.deathYear,
        hookQuote: p.hookQuote,
        coreBranch: p.coreBranch,
        networkX: netPos.get(p.slug)!.x,
        networkY: netPos.get(p.slug)!.y,
        shortSummary: p.shortSummary,
        fullBiography: p.fullBiography,
        // The seed still lists free copies as "primary sources"; they live on the works now.
        importantWorks: mergeSources(p.importantWorks, p.primarySources),
        keyTakeaways: p.keyTakeaways,
      })),
    ),
    db.insert(t.philosopherLinks).values([
      ...MENTORSHIPS.map(([from, to, strength]) => ({
        sourceId: need(thinkerIds, from),
        targetId: need(thinkerIds, to),
        type: "mentorship" as const,
        strength,
      })),
      ...INFLUENCES.map(([from, to, strength]) => ({
        sourceId: need(thinkerIds, from),
        targetId: need(thinkerIds, to),
        type: "influence" as const,
        strength,
      })),
    ]),
    db.insert(t.schools).values(
      SCHOOLS.map((s) => ({
        id: need(schoolIds, s.slug),
        status: s.draft ? ("draft" as const) : ("published" as const),
        title: s.title,
        slug: s.slug,
        eraRange: s.eraRange,
        startYear: s.startYear,
        tagline: s.tagline,
        networkX: linPos.get(s.slug)!.x,
        networkY: linPos.get(s.slug)!.y,
        description: s.description,
        coreIdeas: s.coreIdeas,
      })),
    ),
    db.insert(t.schoolMembers).values(
      SCHOOLS.flatMap((s) =>
        s.members.map(([slug, isKeyThinker], position) => ({
          schoolId: need(schoolIds, s.slug),
          philosopherId: need(thinkerIds, slug),
          isKeyThinker,
          position,
        })),
      ),
    ),
    db.insert(t.schoolLinks).values(
      SCHOOL_LINKS.map(([from, to]) => ({ sourceId: need(schoolIds, from), targetId: need(schoolIds, to) })),
    ),
    db.insert(t.learningPaths).values(
      pathRows.map((p) => ({
        id: p.id,
        status: p.draft ? ("draft" as const) : ("published" as const),
        title: p.title,
        slug: p.slug,
        description: p.description,
        difficulty: p.difficulty,
        estimatedMinutes: p.estimatedMinutes,
        tags: p.tags,
      })),
    ),
    db.insert(t.learningPathSteps).values(
      pathRows.flatMap((p) =>
        p.steps.map((s, position) => ({
          pathId: p.id,
          position,
          title: s.title,
          description: s.description,
          type: s.type,
          philosopherId: s.type === "philosopher" ? need(thinkerIds, s.ref) : null,
          schoolId: s.type === "school" ? need(schoolIds, s.ref) : null,
          readingContent: s.type === "reading" ? s.content : "",
        })),
      ),
    ),
  ]);

  const published = (n: number, total: number) => `${total - n} published + ${n} draft`;
  console.log(
    `✓ ${ERAS.length} eras · ${THINKERS.length} thinkers (${published(THINKERS.filter((p) => p.draft).length, THINKERS.length)}) · ` +
      `${MENTORSHIPS.length + INFLUENCES.length} connections · ${SCHOOLS.length} schools · ${PATHS.length} paths`,
  );
  return { thinkerIds, pathIds: new Map(pathRows.map((p) => [p.slug, p.id])) };
}

/* ── Portraits (public domain only) ───────────────────────────────────── */

async function wikiApi(host: string, params: Record<string, string>) {
  const url = new URL(`https://${host}/w/api.php`);
  for (const [k, v] of Object.entries({ format: "json", formatversion: "2", ...params })) url.searchParams.set(k, v);
  const res = await fetch(url, { headers: WIKI_HEADERS });
  if (!res.ok) throw new Error(`${host} API ${res.status}`);
  return res.json();
}

async function seedPortraits(thinkerIds: Map<string, string>) {
  if (SKIP_PORTRAITS) return console.log("· Portraits skipped (--no-portraits)");
  if (!BLOB_TOKEN) return console.log("· Portraits skipped (BLOB_READ_WRITE_TOKEN not set)");

  // 1. Lead image of each Wikipedia article.
  const byTitle = new Map<string, { thumb?: string; file?: string }>();
  for (let i = 0; i < THINKERS.length; i += 20) {
    const chunk = THINKERS.slice(i, i + 20);
    const data = await wikiApi("en.wikipedia.org", {
      action: "query",
      prop: "pageimages",
      piprop: "thumbnail|name",
      pithumbsize: "600",
      redirects: "1",
      titles: chunk.map((p) => p.wiki).join("|"),
    });
    const redirects = new Map<string, string>(
      [...(data.query.redirects ?? []), ...(data.query.normalized ?? [])].map((r: { from: string; to: string }) => [r.to, r.from]),
    );
    for (const page of data.query.pages as { title: string; pageimage?: string; thumbnail?: { source: string } }[]) {
      byTitle.set(redirects.get(page.title) ?? page.title, { thumb: page.thumbnail?.source, file: page.pageimage });
    }
  }

  // 2. Licence of each image file on Commons — keep public domain / CC0 only.
  const files = [...new Set([...byTitle.values()].map((v) => v.file).filter(Boolean))] as string[];
  const licence = new Map<string, string>();
  for (let i = 0; i < files.length; i += 20) {
    const data = await wikiApi("commons.wikimedia.org", {
      action: "query",
      prop: "imageinfo",
      iiprop: "extmetadata",
      titles: files.slice(i, i + 20).map((f) => `File:${f}`).join("|"),
    });
    for (const page of data.query.pages as { title: string; imageinfo?: { extmetadata?: { LicenseShortName?: { value: string } } }[] }[]) {
      licence.set(page.title.replace(/^File:/, "").replace(/ /g, "_"), page.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value ?? "");
    }
  }

  const isFree = (lic: string) => /^(public domain|pd\b|cc0)/i.test(lic.trim());
  let uploaded = 0;
  const skipped: string[] = [];

  await mapLimit(THINKERS, 4, async (p) => {
    const info = byTitle.get(p.wiki);
    const file = info?.file?.replace(/ /g, "_");
    const lic = file ? licence.get(file) ?? "" : "";
    if (!info?.thumb || !file || /\.svg$/i.test(file) || !isFree(lic)) {
      skipped.push(`${p.name} (${!info?.thumb ? "no image" : /\.svg$/i.test(file ?? "") ? "svg" : lic || "unknown licence"})`);
      return;
    }
    try {
      const res = await fetch(info.thumb, { headers: WIKI_HEADERS });
      if (!res.ok) throw new Error(`download ${res.status}`);
      const contentType = res.headers.get("content-type") ?? "image/jpeg";
      const ext = contentType.includes("png") ? "png" : contentType.includes("webp") ? "webp" : "jpg";
      const blob = await put(`${PORTRAIT_FOLDER}/${p.slug}.${ext}`, Buffer.from(await res.arrayBuffer()), {
        access: "private",
        contentType,
        addRandomSuffix: true,
        token: BLOB_TOKEN,
      });
      await db
        .update(t.philosophers)
        .set({ avatarUrl: mediaUrl(blob.pathname) })
        .where(eq(t.philosophers.id, thinkerIds.get(p.slug)!));
      uploaded++;
    } catch (err) {
      skipped.push(`${p.name} (${(err as Error).message})`);
    }
  });

  console.log(`✓ ${uploaded} public-domain portraits uploaded to Blob`);
  if (skipped.length) console.log(`  · Initials instead of a portrait: ${skipped.join(", ")}`);
}

/* ── Personal data ────────────────────────────────────────────────────── */

async function seedUserData(user: ClerkUser, thinkerIds: Map<string, string>, pathIds: Map<string, string>) {
  const email =
    user.email_addresses.find((e) => e.id === user.primary_email_address_id)?.email_address ??
    user.email_addresses[0]?.email_address ??
    "";
  const profile = {
    email,
    username: user.username ?? "",
    firstName: user.first_name ?? "",
    lastName: user.last_name ?? "",
    imageUrl: user.image_url ?? "",
  };

  const noteIds = new Map(NOTES.map((n) => [n.key, id()]));
  const conversationRows = CONVERSATIONS.map((c) => ({ ...c, id: id() }));

  const athenian = pathIds.get("the-athenian-chain")!;
  const athenianSteps = await db
    .select({ id: t.learningPathSteps.id })
    .from(t.learningPathSteps)
    .where(eq(t.learningPathSteps.pathId, athenian))
    .orderBy(t.learningPathSteps.position);

  const viewed = ["plato", "socrates", "aristotle", "epictetus", "marcus-aurelius", "kant"];

  await runBatch([
    db.insert(t.users).values({ id: user.id, ...profile }).onConflictDoUpdate({ target: t.users.id, set: profile }),
    db.insert(t.notes).values(
      NOTES.map((n, i) => {
        const at = daysAgo(n.daysAgo, i * 37);
        return {
          id: noteIds.get(n.key)!,
          userId: user.id,
          title: n.title,
          body: n.body,
          tags: n.tags,
          links: (n.links ?? []).map((k) => noteIds.get(k)!).filter(Boolean),
          marginalia: (n.marginalia ?? []).map((text, j) => ({ id: `m${i}${j}`, text, createdAt: at.getTime() + 60_000 })),
          pinned: n.pinned ?? false,
          wordCount: n.body.trim().split(/\s+/).filter(Boolean).length,
          createdAt: at,
          updatedAt: at,
        };
      }),
    ),
    db
      .insert(t.userPrefs)
      .values({ userId: user.id })
      .onConflictDoNothing(),
    db.insert(t.conversations).values(
      conversationRows.map((c) => ({
        id: c.id,
        userId: user.id,
        philosopherSlug: c.philosopherSlug,
        philosopherName: c.philosopherName,
        createdAt: daysAgo(c.daysAgo, 30),
        updatedAt: daysAgo(c.daysAgo),
      })),
    ),
    db.insert(t.conversationMessages).values(
      conversationRows.flatMap((c) =>
        c.messages.map(([role, content], i) => ({
          conversationId: c.id,
          role,
          content,
          createdAt: daysAgo(c.daysAgo, 30 - i * 2),
        })),
      ),
    ),
    db.insert(t.philosopherViews).values(
      viewed.map((slug, i) => ({
        userId: user.id,
        philosopherId: thinkerIds.get(slug)!,
        viewCount: 1 + ((i * 3) % 5),
        firstViewedAt: daysAgo(10 - i),
        lastViewedAt: daysAgo(i % 3),
      })),
    ),
    // First two steps of "The Athenian Chain" done, so path progress shows 2 of 5.
    db.insert(t.pathStepCompletions).values(
      athenianSteps.slice(0, 2).map((s, i) => ({ userId: user.id, stepId: s.id, completedAt: daysAgo(4 - i) })),
    ),
  ]);

  console.log(
    `✓ For ${email}: ${NOTES.length} notes · ${CONVERSATIONS.length} dialogues · ${viewed.length} viewed thinkers · 2 path steps done`,
  );
}

/* ── Main ─────────────────────────────────────────────────────────────── */

async function main() {
  const host = new URL(DATABASE_URL!).hostname;
  console.log(`Database: ${host}`);
  if (!CONFIRMED) {
    console.log(
      CLEAR_ONLY
        ? "\nThis DELETES all eras, thinkers, schools and learning paths (and portraits) in that database.\nRe-run with --yes to continue."
        : "\nThis REPLACES all eras, thinkers, schools and learning paths in that database with mock data.\nRe-run with --yes to continue.",
    );
    process.exit(1);
  }

  try {
    await db.select({ id: t.eras.id }).from(t.eras).limit(1);
  } catch (err) {
    console.error("The tables don't exist yet. Run `npm run db:migrate` first.\n", (err as Error).message);
    process.exit(1);
  }

  let user: ClerkUser | null = null;
  if (USER_EMAIL) {
    user = await findClerkUser(USER_EMAIL);
    if (!user) {
      console.warn(
        `! No Clerk user with email ${USER_EMAIL} in this Clerk instance. Sign in once on the site with it, then re-run. Continuing with content only.`,
      );
    }
  }

  if (USER_ONLY) {
    if (!user) {
      console.error("--user-only needs --user <email> of an existing Clerk user.");
      process.exit(1);
    }
    // Keep the existing content; just rebuild this user's notes, dialogues and progress.
    const [thinkers, paths] = await Promise.all([
      db.select({ slug: t.philosophers.slug, id: t.philosophers.id }).from(t.philosophers),
      db.select({ slug: t.learningPaths.slug, id: t.learningPaths.id }).from(t.learningPaths),
    ]);
    if (!paths.some((p) => p.slug === "the-athenian-chain")) {
      console.error("No seeded content found. Run `npm run db:seed -- --yes` first.");
      process.exit(1);
    }
    await clearUserData(db, user.id);
    await seedUserData(user, new Map(thinkers.map((r) => [r.slug, r.id])), new Map(paths.map((r) => [r.slug, r.id])));
    return console.log("Done.");
  }

  await clearContent(db);
  if (user) await clearUserData(db, user.id);
  if (CLEAR_ONLY) return console.log("Done.");

  const { thinkerIds, pathIds } = await seedContent();
  await seedPortraits(thinkerIds);
  if (user) await seedUserData(user, thinkerIds, pathIds);

  const published = await db
    .select({ n: t.philosophers.id })
    .from(t.philosophers)
    .where(inArray(t.philosophers.status, ["published"]));
  console.log(`\nDone. ${published.length} published thinkers are live.`);
  console.log("If a dev server is running, restart it so cached pages pick up the new data.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
