# Orbitly

An all-in-one CRM and marketing platform for agencies and the businesses they serve: contacts,
conversations, pipelines, bookings, funnels, automations and more, under one login.
"Orbitly" is a working name; change `NEXT_PUBLIC_APP_NAME` to rebrand.

This repository is built in 14 roadmap steps. **Step 1 (this code) is the foundation**: monorepo,
Supabase-backed auth, the multi-tenant data model with enforced isolation, background jobs, and the
app shell that later modules plug into.

| Step | Module | Status |
|---|---|---|
| 1 | Foundation: monorepo, auth, agencies, sub-accounts, roles, app shell | ✅ |
| 2 | CRM: contacts, tags, custom fields, companies | |
| 3 | Pipelines and opportunities | |
| 4 | Unified inbox: SMS, email, social | |
| 5 | Calendars and booking | |
| 6 | Funnel and website builder | |
| 7 | Forms and surveys | |
| 8 | Workflow automation engine | |
| 9 | Email and SMS campaigns | |
| 10 | Payments, invoices, SaaS billing | |
| 11 | Reputation and reviews | |
| 12 | Reporting dashboards | |
| 13 | AI assistants | |
| 14 | White-labeling and agency SaaS mode | |

## Tech stack

| Layer | Choice |
|---|---|
| Monorepo | pnpm workspaces + Turborepo, TypeScript everywhere |
| Web | Next.js 16 (App Router, Server Actions), Tailwind CSS 4, shadcn/ui components |
| API | NestJS 12 (REST) |
| Database | Supabase Postgres, accessed through Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Supabase Auth (email + password, invites, password reset); the API verifies its JWTs |
| Files | Supabase Storage, private bucket `media`, signed upload/read URLs |
| Jobs | BullMQ on Redis (local Docker, or Upstash/Redis Cloud in production) |
| Validation | zod schemas shared by web and API (`packages/shared`) |

## Repository layout

```
apps/
  api/        NestJS API: auth guard, tenant guard, agencies, locations, media, health, queues
  web/        Next.js app: sign-in/up, onboarding, agency view, sub-account shell
packages/
  db/         Prisma schema, migrations, seed, tenant-scoped client (scopeToLocation)
  shared/     Roles, zod schemas, API types, sidebar module registry
docker-compose.yml   Redis + Mailpit for local development
```

## Supabase setup (one time)

You do not need to send any keys to anyone. Put them only in your local `.env` (git-ignored) and,
later, in your hosting provider's environment settings.

1. **Create a project** at [supabase.com/dashboard](https://supabase.com/dashboard). Pick the region
   closest to your users and save the database password somewhere safe.
2. **Database URLs.** Click **Connect** (top bar), then the **ORMs → Prisma** tab, or the connection
   string list:
   - *Transaction pooler* (port **6543**) → `DATABASE_URL`
   - *Session pooler* (port **5432**) or *Direct connection* → `DIRECT_URL`
   Replace `[YOUR-PASSWORD]` with the database password.
3. **API keys.** Project Settings → **API Keys**. This project uses Supabase's new key format
   (the legacy `anon` / `service_role` keys are being retired):
   - Project URL → `SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_URL` (already filled in `.env.example`)
   - Publishable key `sb_publishable_...` → `SUPABASE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (already filled in)
   - Secret key `sb_secret_...` → `SUPABASE_SECRET_KEY` (**server only, never in the browser or in git**)
4. **JWT keys.** Nothing to do for new projects: the API verifies tokens with the project's signing
   keys (JWKS). Only if your project still uses the *legacy JWT secret*, copy it into `SUPABASE_JWT_SECRET`.
5. **Auth → URL Configuration.** Site URL: `http://localhost:3000` (your real domain later).
   Add Redirect URL: `http://localhost:3000/auth/confirm`.
6. **Auth → Email Templates.** Point the links at our confirm route so sessions work with server rendering:
   - *Confirm signup*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/onboarding`
   - *Invite user*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`
   - *Reset password*: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
   For quick local testing you can instead turn off **Auth → Providers → Email → Confirm email**.
   Supabase's built-in mailer is rate limited; add your own SMTP (Auth → SMTP Settings) before launch.
7. **Storage.** After `.env` is filled in, run `pnpm supabase:storage` to create the private `media`
   bucket (or create it in the dashboard with *Public* off).

Prefer working offline? The [Supabase CLI](https://supabase.com/docs/guides/local-development)
(`supabase start`) runs Postgres, Auth and Storage locally and prints the same URLs and keys.

## Run it locally

Requires Node 22.12+, pnpm 10, and Docker (for Redis).

```bash
pnpm install
cp .env.example .env          # then fill in the Supabase values (see above)
pnpm services:up              # Redis + Mailpit
pnpm db:deploy                # apply migrations to Supabase (uses DIRECT_URL)
pnpm supabase:storage         # create the "media" bucket
pnpm db:seed                  # optional demo agency and users (password: password123)
pnpm dev                      # web on :3000, API on :4000
```

Open http://localhost:3000, create an account, and you land in your first sub-account.
Seeded logins: `owner@demo.test`, `admin@demo.test`, `staff@demo.test`, `client@demo.test`.

Checks:

```bash
pnpm typecheck
pnpm build
pnpm --filter @orbitly/api test   # end-to-end: needs DATABASE_URL, Redis and SUPABASE_JWT_SECRET
```

The API tests do not call Supabase: they sign tokens locally with `SUPABASE_JWT_SECRET`, so for
tests set it to any 32+ character string (e.g. point `.env` at a local Postgres for CI).

## Architecture

### Tenancy model

```
Agency (tenant root, white-label owner)
 ├── AgencyMember   user ↔ agency, role OWNER | ADMIN | USER
 └── Location (sub-account: one client business)
      └── LocationMember  user ↔ location, role ADMIN | USER
User (= Supabase auth.users.id; one login across agencies)
```

- Agency **OWNER/ADMIN** see every location in their agency as location **ADMIN**.
- Agency **USER** and location-only users see only locations they are members of.
- Roles are **not** stored in the token. Every request re-checks membership in the database, so
  removing someone takes effect immediately.

### Request flow

```
Browser ──cookies──▶ Next.js (proxy.ts refreshes Supabase session)
                       │  Server Components / Actions call the API with the access token
                       ▼
                    NestJS API
                       1. JwtAuthGuard   verifies the Supabase JWT (JWKS, cached)
                       2. TenantGuard    any route with :agencyId or :locationId → membership check
                                         (404 if no access, 403 if role too low)
                       3. Controller     reads tenant data through prisma.forLocation(locationId)
                       ▼
                    Supabase Postgres (via Prisma)   ·   Redis (BullMQ)   ·   Supabase Storage
```

### Isolation, in three layers

1. **Route guard.** `TenantGuard` is global: a new controller under `locations/:locationId/...`
   is protected without any extra code. Unknown or foreign ids return 404 so ids cannot be probed.
2. **Scoped Prisma client.** `prisma.forLocation(id)` (from `scopeToLocation` in `packages/db`)
   adds `locationId` to every query on tenant-scoped models and blocks writes to another location.
3. **Database.** Row Level Security is enabled on every table with no policies, so Supabase's
   public Data API (publishable key / signed-in users) cannot read anything. Only the API, connecting as the
   table owner, can. Storage objects live under `{agencyId}/{locationId}/` in a private bucket.

### Background jobs

`QueueModule` connects BullMQ to `REDIS_URL` and registers a `system` queue with an example worker.
`GET /health/queue` round-trips a job. Later steps add queues for automations, campaigns and webhooks.

### API (Step 1)

| Method | Path | Who |
|---|---|---|
| GET | `/health`, `/health/queue` | public |
| GET | `/me` | signed in |
| POST | `/onboarding` | signed in, once: creates profile, agency, first location |
| GET | `/agencies/:agencyId` | agency member |
| GET/POST | `/agencies/:agencyId/locations` | agency ADMIN+ |
| GET/POST | `/agencies/:agencyId/members` | agency ADMIN+ (POST invites by email) |
| GET | `/locations/:locationId` | location member |
| PATCH | `/locations/:locationId` | location ADMIN |
| GET | `/locations/:locationId/activity` | location ADMIN |
| POST | `/locations/:locationId/media/upload-url` | location member |

## Conventions for later steps

- **New sub-account data**: add the model with `locationId` (+ `agencyId`), an index on
  `locationId`, add the model name to `TENANT_SCOPED_MODELS` in `packages/db/src/tenant.ts`, and add
  `ALTER TABLE "X" ENABLE ROW LEVEL SECURITY;` to its migration.
- **New API module**: put routes under `@Controller('locations/:locationId/<module>')`, read and
  write through `prisma.forLocation(locationId)`, validate bodies with `ZodPipe` and a schema in
  `packages/shared`. Use `@RequireLocationRole('ADMIN')` for admin-only actions.
- **New web module**: create `apps/web/app/l/[locationId]/<module>/page.tsx` (it overrides the
  placeholder) and set `ready: true` for it in `packages/shared/src/modules.ts`.
- **Long or retryable work** (sending, syncing, automations) goes on a BullMQ queue, not in the request.
