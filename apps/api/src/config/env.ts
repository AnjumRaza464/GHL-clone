import fs from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { z } from 'zod';

// Load the nearest .env walking up from here (the monorepo root .env in development).
for (let dir = __dirname; dir !== path.dirname(dir); dir = path.dirname(dir)) {
  const file = path.join(dir, '.env');
  if (fs.existsSync(file)) {
    config({ path: file, quiet: true });
    break;
  }
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().default(4000),
  WEB_ORIGIN: z.string().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  /** Only for projects on the legacy HS256 secret; otherwise tokens are checked against JWKS. */
  SUPABASE_JWT_SECRET: z.string().optional().transform((v) => v || undefined),
  SUPABASE_STORAGE_BUCKET: z.string().default('media'),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;
export function env(): Env {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      throw new Error(`Invalid environment:\n${z.prettifyError(parsed.error)}`);
    }
    cached = parsed.data;
  }
  return cached;
}
