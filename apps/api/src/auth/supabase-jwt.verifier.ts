import { Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { AuthUser } from '@orbitly/shared';
import { env } from '../config/env';

/**
 * Verifies Supabase Auth access tokens locally (no network call per request).
 * - Default: the project's asymmetric signing keys, fetched once from its JWKS endpoint and cached.
 * - Legacy projects: set SUPABASE_JWT_SECRET to verify HS256 tokens instead.
 */
@Injectable()
export class SupabaseJwtVerifier {
  private readonly issuer = `${env().SUPABASE_URL.replace(/\/$/, '')}/auth/v1`;
  private readonly secret = env().SUPABASE_JWT_SECRET
    ? new TextEncoder().encode(env().SUPABASE_JWT_SECRET)
    : undefined;
  private readonly jwks = createRemoteJWKSet(new URL(`${this.issuer}/.well-known/jwks.json`));

  async verify(token: string): Promise<AuthUser> {
    const options = { issuer: this.issuer, audience: 'authenticated' };
    const { payload } = this.secret
      ? await jwtVerify<JWTPayload & { email?: string }>(token, this.secret, options)
      : await jwtVerify<JWTPayload & { email?: string }>(token, this.jwks, options);
    if (!payload.sub || !payload.email) throw new Error('Token has no subject or email');
    return { sub: payload.sub, email: payload.email.toLowerCase() };
  }
}
