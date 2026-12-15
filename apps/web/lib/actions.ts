'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { MeResponse } from '@orbitly/shared';
import { api, errorMessage } from './api';
import { SITE_URL } from './config';
import { createSupabaseServer } from './supabase/server';

export type FormState = { error?: string; ok?: string } | undefined;

const str = (form: FormData, k: string) => String(form.get(k) ?? '').trim();

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email: str(form, 'email'), password: str(form, 'password') });
  if (error) return { error: error.message };
  redirect('/');
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.signUp({
    email: str(form, 'email'),
    password: str(form, 'password'),
    options: {
      // Kept on the Supabase user so onboarding can prefill it after email confirmation.
      data: { name: str(form, 'name'), agencyName: str(form, 'agencyName') },
      emailRedirectTo: `${SITE_URL}/auth/confirm?next=/onboarding`,
    },
  });
  if (error) return { error: error.message };
  // With "Confirm email" on (Supabase default) there is no session until they click the link.
  if (!data.session) return { ok: 'Check your inbox and click the link to confirm your email.' };
  redirect('/onboarding');
}

export async function onboardingAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    await api('/onboarding', { method: 'POST', json: { name: str(form, 'name'), agencyName: str(form, 'agencyName') } });
  } catch (e) {
    return { error: errorMessage(e) };
  }
  redirect('/');
}

export async function setPasswordAction(_: FormState, form: FormData): Promise<FormState> {
  const password = str(form, 'password');
  if (password.length < 8) return { error: 'Password must be at least 8 characters' };
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect('/');
}

export async function logoutAction() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect('/login');
}

export async function createLocationAction(agencyId: string, _: FormState, form: FormData): Promise<FormState> {
  try {
    await api(`/agencies/${agencyId}/locations`, {
      method: 'POST',
      json: { name: str(form, 'name'), timezone: str(form, 'timezone') || 'UTC' },
    });
  } catch (e) {
    return { error: errorMessage(e) };
  }
  revalidatePath(`/agency/${agencyId}`);
  return { ok: 'Sub-account created' };
}

export async function inviteMemberAction(agencyId: string, _: FormState, form: FormData): Promise<FormState> {
  const locationId = str(form, 'locationId');
  const role = str(form, 'role');
  const json =
    role === 'AGENCY_ADMIN'
      ? { email: str(form, 'email'), name: str(form, 'name'), agencyRole: 'ADMIN' }
      : { email: str(form, 'email'), name: str(form, 'name'), locationRoles: [{ locationId, role }] };
  try {
    await api(`/agencies/${agencyId}/members`, { method: 'POST', json });
  } catch (e) {
    return { error: errorMessage(e) };
  }
  revalidatePath(`/agency/${agencyId}`);
  return { ok: 'Invite sent' };
}

export async function updateLocationAction(locationId: string, _: FormState, form: FormData): Promise<FormState> {
  const json: Record<string, string> = {};
  for (const k of ['name', 'timezone', 'phone', 'website']) {
    const v = str(form, k);
    if (v) json[k] = v;
  }
  try {
    await api(`/locations/${locationId}`, { method: 'PATCH', json });
  } catch (e) {
    return { error: errorMessage(e) };
  }
  revalidatePath(`/l/${locationId}`, 'layout');
  return { ok: 'Saved' };
}

export async function getMe() {
  return api<MeResponse>('/me');
}
