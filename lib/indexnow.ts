import { SITE_URL } from "@/lib/site";

/*
 * IndexNow (indexnow.org): tells Bing, Yandex, Seznam and Naver at once that pages changed.
 * The key is public by design (served at INDEXNOW_KEY_PATH, which proves we own the host),
 * so it lives here rather than in an env var.
 */
export const INDEXNOW_KEY = "86e68cdc9eafdb66b75ce3877c1ae392";
export const INDEXNOW_KEY_PATH = "/indexnow.txt";

const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000;

/** Submits site paths ("/philosophers/kant") or full URLs on this host. Returns the HTTP status of each request. */
export async function submitToIndexNow(pathsOrUrls: string[]): Promise<number[]> {
  const host = new URL(SITE_URL).host;
  const urls = [...new Set(pathsOrUrls.map((p) => new URL(p, SITE_URL).toString()))].filter((u) => new URL(u).host === host);
  const statuses: number[] = [];
  for (let i = 0; i < urls.length; i += MAX_URLS) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host,
        key: INDEXNOW_KEY,
        keyLocation: new URL(INDEXNOW_KEY_PATH, SITE_URL).toString(),
        urlList: urls.slice(i, i + MAX_URLS),
      }),
    });
    statuses.push(res.status);
  }
  return statuses;
}
