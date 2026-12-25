import { execFile } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";

// Reads Google Search Console with read-only access. Credentials stay outside the repository.
//   npm run search-console -- login
//   npm run search-console -- traffic [days]
//   npm run search-console -- index

const CONFIG_DIR = join(homedir(), ".config", "nousophia");
const CLIENT_FILE = join(CONFIG_DIR, "google-client.json");
const TOKEN_FILE = join(CONFIG_DIR, "google-token.json");
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
const DOMAIN = "nousophia.com";
const SITEMAP = `https://www.${DOMAIN}/sitemap.xml`;
const API = "https://searchconsole.googleapis.com";

type Client = { client_id: string; client_secret: string };
type Row = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number };
type Inspection = {
  inspectionResult?: {
    indexStatusResult?: { verdict?: string; coverageState?: string; lastCrawlTime?: string };
  };
};

async function readClient(): Promise<Client> {
  const file = JSON.parse(await readFile(CLIENT_FILE, "utf8")) as { installed?: Client };
  if (!file.installed) throw new Error("The client file is not of type “Desktop app”.");
  return file.installed;
}

async function requestToken(params: Record<string, string>): Promise<Record<string, string>> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams(params),
  });
  const body = (await response.json()) as Record<string, string>;
  if (!response.ok) throw new Error(`Google refused the sign-in: ${body.error} ${body.error_description ?? ""}`);
  return body;
}

async function login(): Promise<void> {
  const client = await readClient();
  const verifier = randomBytes(48).toString("base64url");
  const state = randomBytes(16).toString("hex");
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const redirect = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: client.client_id,
    redirect_uri: redirect,
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
  }).toString();

  const code = new Promise<string>((resolve, reject) => {
    server.on("request", (request, response) => {
      const query = new URL(request.url ?? "/", redirect).searchParams;
      const received = query.get("code");
      if (query.get("state") !== state) {
        response.writeHead(400).end();
        return;
      }
      response.end(received ? "Signed in. You can close this tab." : "Sign-in was cancelled.");
      if (received) resolve(received);
      else reject(new Error(`Sign-in failed: ${query.get("error")}`));
    });
  });
  console.log(`Sign in here:\n${url}`);
  execFile("open", [url.toString()], () => {});

  try {
    const token = await requestToken({
      ...client,
      code: await code,
      code_verifier: verifier,
      redirect_uri: redirect,
      grant_type: "authorization_code",
    });
    await mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
    await writeFile(TOKEN_FILE, JSON.stringify({ refresh_token: token.refresh_token }), { mode: 0o600 });
    await chmod(TOKEN_FILE, 0o600);
  } finally {
    server.close();
    server.closeAllConnections();
  }
  console.log(`Signed in. Property: ${await findProperty(await accessToken())}`);
}

async function accessToken(): Promise<string> {
  const { client_id, client_secret } = await readClient();
  const { refresh_token } = JSON.parse(await readFile(TOKEN_FILE, "utf8")) as { refresh_token: string };
  const token = await requestToken({ client_id, client_secret, refresh_token, grant_type: "refresh_token" });
  return token.access_token;
}

async function call<T>(token: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  return (await response.json()) as T;
}

async function findProperty(token: string): Promise<string> {
  const { siteEntry = [] } = await call<{ siteEntry?: { siteUrl: string; permissionLevel: string }[] }>(
    token,
    "/webmasters/v3/sites",
  );
  const candidates = [`sc-domain:${DOMAIN}`, `https://www.${DOMAIN}/`, `https://${DOMAIN}/`];
  const usable = new Set(siteEntry.filter((s) => s.permissionLevel !== "siteUnverifiedUser").map((s) => s.siteUrl));
  const property = candidates.find((candidate) => usable.has(candidate));
  if (!property) throw new Error(`This Google account has no verified property for ${DOMAIN}.`);
  return property;
}

function daysAgo(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10);
}

async function traffic(days: number): Promise<void> {
  const token = await accessToken();
  const property = encodeURIComponent(await findProperty(token));
  const range = { startDate: daysAgo(days), endDate: daysAgo(0) };
  const [totals, ...tables] = await Promise.all(
    [[], ["query"], ["page"], ["country"], ["date"]].map((dimensions) =>
      call<{ rows?: Row[] }>(token, `/webmasters/v3/sites/${property}/searchAnalytics/query`, {
        ...range,
        dimensions,
        rowLimit: 1000,
      }),
    ),
  );
  const format = (row: Row) =>
    `${row.clicks} clicks, ${row.impressions} impressions, ${(row.ctr * 100).toFixed(1)}% CTR, position ${row.position.toFixed(1)}`;
  console.log(`${range.startDate} to ${range.endDate}: ${totals.rows?.[0] ? format(totals.rows[0]) : "no data"}`);
  ["Searches", "Pages", "Countries", "Days"].forEach((title, index) => {
    const rows = tables[index].rows ?? [];
    console.log(`\n${title} (${rows.length})`);
    for (const row of rows.slice(0, 40)) console.log(`  ${row.keys[0]}: ${format(row)}`);
  });
}

async function indexStatus(): Promise<void> {
  const token = await accessToken();
  const siteUrl = await findProperty(token);
  const response = await fetch(SITEMAP);
  if (!response.ok) throw new Error(`Sitemap answered ${response.status}`);
  const urls = [...(await response.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  const groups = new Map<string, string[]>();
  const queue = [...urls];
  // Google allows 600 inspections a minute and 2,000 a day for one site.
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const started = Date.now();
      let state: string;
      try {
        const result = await call<Inspection>(token, "/v1/urlInspection/index:inspect", { inspectionUrl: url, siteUrl });
        state = result.inspectionResult?.indexStatusResult?.coverageState ?? "Unknown";
      } catch (error) {
        state = `Check failed: ${String(error).slice(0, 120)}`;
      }
      groups.set(state, [...(groups.get(state) ?? []), url]);
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1000 - (Date.now() - started))));
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  console.log(`${urls.length} pages in the sitemap`);
  for (const [state, pages] of [...groups].sort((a, b) => b[1].length - a[1].length)) {
    console.log(`\n${state}: ${pages.length}`);
    for (const page of pages) console.log(`  ${page}`);
  }
}

const [command, argument] = process.argv.slice(2);
const commands: Record<string, () => Promise<void>> = {
  login,
  traffic: () => traffic(Number(argument) || 28),
  index: indexStatus,
};
const run = commands[command];
if (!run) {
  console.error("Usage: npm run search-console -- login | traffic [days] | index");
  process.exit(1);
}
run().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
