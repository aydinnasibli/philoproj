# The Living Manuscript

An interactive map of the world’s philosophy: thinkers, schools, lineages and the connections between them.

## Stack

| Layer | Tool |
|---|---|
| Framework | Next.js 16 (App Router, Cache Components), React 19, TypeScript |
| Styling | Tailwind CSS v4, next-themes |
| Auth | Clerk (admin = `publicMetadata.role === "admin"`) |
| Database | Neon Postgres via Drizzle ORM (`db/schema.ts`) |
| Files | Vercel Blob, private store, served through `/media` (portraits uploaded in `/admin`) |
| Analytics + errors | PostHog (proxied through `/ingest`, cookie banner, cookieless until consent) |
| AI dialogue | OpenAI chat completions |
| Rate limiting | Upstash Redis |
| Hosting | Vercel |

## Environment variables

Pull them from Vercel: `vercel env pull .env.local --environment=production`

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | yes | Neon (added by the Vercel ↔ Neon integration). `DATABASE_URL_UNPOOLED` is used for migrations when present. |
| `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | yes | |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | yes | |
| `BLOB_READ_WRITE_TOKEN` | for uploads | Added by the Vercel Blob integration. The store is **private**; portraits are served from `/media/…` by `app/media/[...path]/route.ts`. |
| `NEXT_PUBLIC_POSTHOG_KEY` | for analytics | Project API key (`phc_…`). |
| `NEXT_PUBLIC_POSTHOG_HOST` | for analytics | `https://us.i.posthog.com` or `https://eu.i.posthog.com` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | for dialogue | Model defaults to `gpt-4o-mini`. |
| `CLERK_WEBHOOK_SIGNING_SECRET` | recommended | Clerk → Webhooks → endpoint `/api/webhooks/clerk` (events: `user.created`, `user.updated`, `user.deleted`). |
| `NEXT_PUBLIC_SITE_URL` | recommended | Canonical URL, e.g. `https://thelivingmanuscript.com`. |

## Admin access

1. Clerk Dashboard → **Sessions** → *Customize session token* → add `{"metadata": "{{user.public_metadata}}"}`.
2. Clerk Dashboard → **Users** → your user → *Metadata* → **Public**: `{"role": "admin"}`.
3. Sign in and open `/admin`. Other admins can then be added from `/admin/users`.

Content (thinkers, schools, eras, learning paths) lives in `content/`, one JSON file per item (see [content/README.md](content/README.md)), and is copied into the database with `npm run content:push`. It can also be edited in `/admin`; run `npm run content:pull` afterwards to bring those edits back into the files. Thinkers, schools and paths are only shown on the site once their status is **Published**.

## Commands

```bash
npm run dev          # local dev server
npm run typecheck
npm run lint

npm run db:generate  # create a SQL migration after editing db/schema.ts
npm run db:migrate   # apply pending migrations to DATABASE_URL
npm run db:studio    # browse the database

npm run content:push                         # show how content/ differs from the database
npm run content:push -- --yes                # write content/ into the database
npm run content:pull                         # write the database (e.g. /admin edits) back into content/
```

Schema changes: edit `db/schema.ts` → `npm run db:generate` → review the SQL in `db/migrations/` → `npm run db:migrate` → commit the migration together with the code.
