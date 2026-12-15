/**
 * Creates the private Supabase Storage bucket used for uploads (SUPABASE_STORAGE_BUCKET, default
 * "media"). Safe to run more than once. Run with: pnpm supabase:storage
 */
import path from 'node:path';
import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

config({ path: path.resolve(__dirname, '../../../.env'), quiet: true });
const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'media';
const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

async function main() {
  const { data } = await supabase.storage.getBucket(bucket);
  if (data) {
    console.log(`Bucket "${bucket}" already exists (public: ${data.public}).`);
    return;
  }
  const { error } = await supabase.storage.createBucket(bucket, {
    public: false, // reads go through signed URLs issued by the API
    fileSizeLimit: '50MB',
  });
  if (error) throw error;
  console.log(`Created private bucket "${bucket}".`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
