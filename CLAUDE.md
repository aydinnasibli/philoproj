# Nousophia

An interactive map of the world’s philosophy (thinkers, schools, lineages, and books read in the app) for curious general readers. UI and content are in English; no i18n.

- Stack: Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS v4, TypeScript 6, ESLint 10 flat config. Neon Postgres + Drizzle, Clerk, Upstash rate limiting, Vercel Blob, PostHog, OpenAI (`/dialogue`); hosted on Vercel.
- Commands: `npm run dev`, `build`, `start`, `lint`, `typecheck`, `analyze`. There are no tests.
- Database: `npm run db:generate` (after editing `db/schema.ts`; review the SQL in `db/migrations/`), `db:migrate`, `db:studio`.
- Content: `npm run content:push` shows the diff and writes only with `-- --yes` (`--prune` also deletes); `content:pull` writes the database back to files (never books).
- IndexNow (Bing etc.): admin saves ping changed pages on production by themselves; after a content push goes live (next deploy), run `npm run indexnow` to submit the whole sitemap. Key in `lib/indexnow.ts`, served at `/indexnow.txt`.
- `.env.local` is pulled from Vercel **production** (see README), so `db:migrate`, `db:studio` and `content:*` work on the database named there.
- `content/` holds eras, thinkers, schools, paths, questions (one JSON per slug) and books; format in `content/README.md`, limits in `db/content/format.ts`. The site reads the database, not these files: a push shows on the deployed site only after the next deploy. Thinkers, schools, paths and questions appear only when `published`. `content:push` refuses a question's quote that is not word for word in the book.
- Routes are in `app/` (`/admin` edits content), components in `components/<area>/`. Public reads go in `lib/content.ts` (`use cache` + tags from `lib/content-tags.ts`); admin actions call `requireAdmin()` and `updateTag()`.
- `lib/book-rights.ts` lists books still in copyright outside the US; `proxy.ts` answers 451 for them by country. Add new books there when a contributor died in 1926 or later.
- `proxy.ts` handles route protection and the CSP (add any new external origin there). PostHog is proxied through `/ingest`.
- Neon's HTTP driver has no interactive transactions: use `db.batch([...])`.
- Env vars (checked in `lib/env.ts`, listed in `.env.example`): `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `BLOB_READ_WRITE_TOKEN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `NEXT_PUBLIC_SITE_URL`.
- Design: `DESIGN.md` and `PRODUCT.md`; tokens and utilities (including the shared `page-container`) in `app/globals.css`. Light by default, whatever the OS setting. The sans font is the system stack, not Inter as `DESIGN.md` says.
@AGENTS.md
