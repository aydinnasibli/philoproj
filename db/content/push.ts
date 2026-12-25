/*
 * Repo → database: checks the files in content/ and writes what differs into the database, matched by
 * slug. Ids stay the same, so readers' views and path progress are kept.
 *
 *   npm run content:push                    show what would change (nothing is written)
 *   npm run content:push -- --yes           write it
 *   npm run content:push -- --yes --prune   also delete items that have no file (a thinker's books go with them)
 *
 * Eras, thinkers, schools, paths and questions are written in one transaction; then each changed book in its own.
 *
 * The site caches content for weeks: an /admin save clears that cache, this script cannot. Changes
 * show on a deployed site after its next deploy, or after saving any item of the same kind in /admin.
 */

import { apply, applyBooks, connect, diff, diffBooks, printBookDiff, printDiff, snapshot, snapshotBooks } from "./database";
import { readBooks, readContent } from "./files";

async function main() {
  const write = process.argv.includes("--yes");
  const prune = process.argv.includes("--prune");

  const files = readContent();
  const books = readBooks(files);
  const { db, host } = connect();
  console.log(`Database: ${host}\n`);

  const [snap, bookSnap] = await Promise.all([snapshot(db), snapshotBooks(db)]);
  const d = diff(files, snap.content);
  const bd = diffBooks(books, bookSnap);
  const total = printDiff(d) + printBookDiff(bd);
  const onlyInDb = Object.values(d).reduce((n, r) => n + r.removed.length, 0) + bd.removed.length;

  if (total === onlyInDb && (!prune || onlyInDb === 0)) {
    console.log("\nThe database already matches the files.");
    if (onlyInDb) console.log("Items marked - are only in the database: push with --prune to delete them.");
    return;
  }
  if (!write) {
    console.log("\nNothing written. Re-run with --yes to write these changes" + (onlyInDb && !prune ? " (add --prune to also delete the items marked -)." : "."));
    return;
  }

  const statements = await apply(db, files, snap, d, { prune });
  console.log(statements ? `\n✓ Content written in one transaction (${statements} statements).` : "");
  // A pruned thinker took their books with it: only prune the books still there.
  const after = prune ? await snapshotBooks(db) : bookSnap;
  const bookStatements = await applyBooks(db, books, after, prune ? diffBooks(books, after) : bd, { prune });
  if (bookStatements) console.log(`✓ Books written (${bookStatements} statements).`);
  if (onlyInDb && !prune) console.log("Items marked - were left in the database.");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
