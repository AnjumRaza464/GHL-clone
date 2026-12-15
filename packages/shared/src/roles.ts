/**
 * Role model.
 *
 * Tenancy is two levels deep: an Agency owns many Locations (sub-accounts).
 * A user holds at most one role per agency and at most one role per location.
 * Agency OWNER/ADMIN roles implicitly grant LOCATION_ADMIN on every location of that agency.
 */
export const AgencyRole = { OWNER: 'OWNER', ADMIN: 'ADMIN', USER: 'USER' } as const;
export type AgencyRole = (typeof AgencyRole)[keyof typeof AgencyRole];

export const LocationRole = { ADMIN: 'ADMIN', USER: 'USER' } as const;
export type LocationRole = (typeof LocationRole)[keyof typeof LocationRole];

const agencyRank: Record<AgencyRole, number> = { USER: 1, ADMIN: 2, OWNER: 3 };
const locationRank: Record<LocationRole, number> = { USER: 1, ADMIN: 2 };

export function agencyRoleAtLeast(role: AgencyRole | null | undefined, min: AgencyRole): boolean {
  return !!role && agencyRank[role] >= agencyRank[min];
}

export function locationRoleAtLeast(role: LocationRole | null | undefined, min: LocationRole): boolean {
  return !!role && locationRank[role] >= locationRank[min];
}

/** Agency OWNER/ADMIN see every location in their agency as LOCATION ADMIN. */
export function effectiveLocationRole(
  agencyRole: AgencyRole | null | undefined,
  locationRole: LocationRole | null | undefined,
): LocationRole | null {
  if (agencyRoleAtLeast(agencyRole, AgencyRole.ADMIN)) return LocationRole.ADMIN;
  return locationRole ?? null;
}
