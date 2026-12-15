import type { AgencyRole, LocationRole } from './roles';

/**
 * What the API takes from a verified Supabase access token. Tenant access is never in the token:
 * it is re-checked against the database on every request.
 */
export interface AuthUser {
  /** Supabase auth.users.id, equal to our User.id */
  sub: string;
  email: string;
}

export interface MeLocation {
  id: string;
  name: string;
  agencyId: string;
  role: LocationRole;
}

export interface MeAgency {
  id: string;
  name: string;
  role: AgencyRole | null;
}

export interface MeResponse {
  /** false until POST /onboarding has created the profile and agency. */
  onboarded: boolean;
  user: { id: string; email: string; name: string };
  agencies: MeAgency[];
  locations: MeLocation[];
}
