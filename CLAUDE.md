# Notes for AI assistants working in this repo

Read README.md, especially "Architecture" and "Conventions for later steps", before changing code.

- Every sub-account table needs `locationId`, an entry in `TENANT_SCOPED_MODELS`
  (`packages/db/src/tenant.ts`) and `ENABLE ROW LEVEL SECURITY` in its migration.
- API routes for sub-account data live under `locations/:locationId/...` and use
  `prisma.forLocation(locationId)`; never query tenant tables through the unscoped client.
- Shared request schemas and types go in `packages/shared`; rebuild it (`pnpm --filter @orbitly/shared build`)
  before typechecking apps.
- Auth is Supabase Auth. The API only verifies tokens; it never handles passwords.
- Run `pnpm --filter @orbitly/api test` after touching auth, tenancy or the db package.
