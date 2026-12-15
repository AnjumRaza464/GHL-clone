import path from 'node:path';
import { config } from 'dotenv';
import { defineConfig, env } from 'prisma/config';

// Load the monorepo root .env so every package shares one config file.
config({ path: path.resolve(__dirname, '../../.env') });

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  // Migrations need a direct (non-pooled) connection. On Supabase that is the session/direct URL.
  datasource: { url: env('DIRECT_URL') },
});
