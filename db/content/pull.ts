/*
 * Database → repo: writes every era, thinker, school and learning path in the database to its file in
 * content/, and removes files of items no longer in the database. Run it after editing in /admin, then
 * review the change with git diff. Books are not pulled: they are only written from content/books/.
 *
 *   npm run content:pull
 */

import { connect, snapshot } from "./database";
import { readContent, writeContent } from "./files";

async function main() {
  const { db, host } = connect();
  console.log(`Database: ${host}`);
  const { content } = await snapshot(db);
  const { written, removed } = writeContent(content);

  for (const f of written) console.log(`  ✎ content/${f}`);
  for (const f of removed) console.log(`  ✕ content/${f}`);
  console.log(
    `✓ ${content.eras.length} eras · ${content.thinkers.length} thinkers · ${content.schools.length} schools · ${content.paths.length} paths` +
      ` (${written.length} files written, ${removed.length} removed)`,
  );

  // Say so now if something in the database would not pass `content:push` (e.g. a step whose thinker was deleted).
  try {
    readContent();
  } catch (err) {
    console.warn(`\n! ${(err as Error).message}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
