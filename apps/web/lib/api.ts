import 'server-only';
import { redirect } from 'next/navigation';
import { API_URL } from './config';
import { createSupabaseServer } from './supabase/server';

export class ApiError extends Error {
  constructor(public status: number, public body: any) {
    super(typeof body?.message === 'string' ? body.message : `API error ${status}`);
  }
}

/**
 * Server-side call to our API with the user's Supabase access token. The API verifies the token
 * itself, so it is the trust boundary. proxy.ts keeps the token fresh; a 401 means signed out.
 */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getSession();
  const headers = new Headers(init.headers);
  if (data.session) headers.set('Authorization', `Bearer ${data.session.access_token}`);
  if (init.json !== undefined) headers.set('Content-Type', 'application/json');
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    body: init.json !== undefined ? JSON.stringify(init.json) : init.body,
    cache: 'no-store',
  });
  if (res.status === 401) redirect('/login');
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) {
    const issues = e.body?.issues as { path: string; message: string }[] | undefined;
    if (issues?.length) return issues.map((i) => `${i.path}: ${i.message}`).join(', ');
    return e.message;
  }
  if (e instanceof Error && e.message) return e.message;
  return 'Something went wrong. Please try again.';
}
