/*
 * One-time move (December 2026): the thinker page's "Read the original" sources become part of the
 * works they belong to (their link and excerpt go onto the work; a source with no matching work
 * becomes a work). Safe to run again: it only adds what is missing.
 *
 *   npx tsx db/texts/move-sources.ts            show what would change
 *   npx tsx db/texts/move-sources.ts --write    change it
 *
 * The old `primary_sources` column is left as it was, so the site still running the old code keeps
 * working until the new code is deployed; it can be dropped after that.
 */

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq, sql } from "drizzle-orm";
import * as t from "../schema";
import { mergeSources } from "./works";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Rely on the shell environment.
}

async function main() {
  const write = process.argv.includes("--write");
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set.");
  const db = drizzle({ client: neon(url), schema: t, casing: "snake_case" });

  const rows = await db
    .select({ id: t.philosophers.id, slug: t.philosophers.slug, works: t.philosophers.importantWorks, sources: t.philosophers.primarySources })
    .from(t.philosophers)
    .where(sql`jsonb_array_length(${t.philosophers.primarySources}) > 0`);

  for (const r of rows) {
    const merged = mergeSources(r.works, r.sources);
    const changed = JSON.stringify(merged) !== JSON.stringify(r.works);
    const added = merged.length - r.works.length;
    console.log(`${r.slug}: ${r.sources.length} source(s) → ${changed ? `${added ? `${added} new work(s), ` : ""}links/excerpts on works` : "nothing to change"}`);
    if (write && changed) await db.update(t.philosophers).set({ importantWorks: merged }).where(eq(t.philosophers.id, r.id));
  }
  console.log(write ? "Written." : "Nothing written: run with --write to apply.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
