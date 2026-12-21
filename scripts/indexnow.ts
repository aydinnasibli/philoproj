/*
 * Submits every URL in the live sitemap to IndexNow (Bing, Yandex, Seznam, Naver).
 * Run after a deploy that changed content, e.g. after `content:push -- --yes` and the next deploy:
 *   npm run indexnow
 */
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH, submitToIndexNow } from "../lib/indexnow";
import { SITE_URL } from "../lib/site";

async function main() {
  // Engines fetch the key file to check we own the host; fail early if the deploy doesn't serve it yet.
  const keyRes = await fetch(new URL(INDEXNOW_KEY_PATH, SITE_URL));
  const served = keyRes.ok ? (await keyRes.text()).trim() : "";
  if (served !== INDEXNOW_KEY) {
    throw new Error(`${SITE_URL}${INDEXNOW_KEY_PATH} does not serve the IndexNow key (status ${keyRes.status}). Deploy first.`);
  }

  const sitemap = await fetch(new URL("/sitemap.xml", SITE_URL)).then((r) => r.text());
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!.trim());
  if (urls.length === 0) throw new Error("The sitemap lists no URLs.");

  const statuses = await submitToIndexNow([...urls, "/llms.txt"]);
  console.log(`IndexNow: submitted ${urls.length + 1} URLs for ${new URL(SITE_URL).host} → HTTP ${statuses.join(", ")}`);
  // 200 = accepted, 202 = accepted, key check pending.
  if (statuses.some((s) => s !== 200 && s !== 202)) process.exitCode = 1;
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
