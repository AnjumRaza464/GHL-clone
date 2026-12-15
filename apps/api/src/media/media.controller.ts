import { randomUUID } from 'node:crypto';
import { Body, Controller, Post } from '@nestjs/common';
import { mediaUploadSchema, type MediaUploadInput } from '@orbitly/shared';
import { ZodPipe } from '../common/zod.pipe';
import { SupabaseAdminService } from '../supabase/supabase-admin.service';
import type { LocationAccess } from '../tenancy/access.service';
import { Tenant } from '../tenancy/decorators';

/**
 * File uploads go browser -> Supabase Storage directly, with a signed URL from here.
 * Every object path starts with `{agencyId}/{locationId}/`, so files are partitioned per tenant
 * and the bucket stays private (reads also go through signed URLs).
 */
@Controller('locations/:locationId/media')
export class MediaController {
  constructor(private readonly supabase: SupabaseAdminService) {}

  @Post('upload-url')
  async uploadUrl(@Tenant() t: LocationAccess, @Body(new ZodPipe(mediaUploadSchema)) body: MediaUploadInput) {
    const safe = body.fileName.replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-100);
    const path = `${t.agencyId}/${t.locationId}/${randomUUID()}-${safe}`;
    const { signedUrl, token } = await this.supabase.createSignedUploadUrl(path);
    return { path, signedUrl, token };
  }
}
