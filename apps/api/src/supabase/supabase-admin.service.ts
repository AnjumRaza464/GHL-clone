import { BadRequestException, Injectable } from '@nestjs/common';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env';

/**
 * Server-side Supabase client with the secret key (sb_secret_...). Never expose this key to the browser.
 * Wraps the few admin calls the API needs so tests can replace them.
 */
@Injectable()
export class SupabaseAdminService {
  readonly client: SupabaseClient = createClient(env().SUPABASE_URL, env().SUPABASE_SECRET_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  /** Sends a Supabase invite email; the user sets a password from the link. Returns the auth user id. */
  async inviteUser(email: string, name: string, redirectTo?: string): Promise<string> {
    const { data, error } = await this.client.auth.admin.inviteUserByEmail(email, { data: { name }, redirectTo });
    if (error || !data.user) throw new BadRequestException(error?.message ?? 'Could not invite user');
    return data.user.id;
  }

  /** A one-time URL the browser can PUT a file to, straight into Storage. */
  async createSignedUploadUrl(path: string) {
    const { data, error } = await this.client.storage.from(env().SUPABASE_STORAGE_BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new BadRequestException(error?.message ?? 'Could not create upload URL');
    return data;
  }

  async createSignedReadUrl(path: string, expiresInSeconds = 3600) {
    const { data, error } = await this.client.storage
      .from(env().SUPABASE_STORAGE_BUCKET)
      .createSignedUrl(path, expiresInSeconds);
    if (error || !data) throw new BadRequestException(error?.message ?? 'Could not create file URL');
    return data.signedUrl;
  }
}
