import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AgencyRole, LocationRole } from '@orbitly/shared';
import type { AgencyAccess, LocationAccess } from './access.service';

export const MIN_AGENCY_ROLE = 'minAgencyRole';
export const MIN_LOCATION_ROLE = 'minLocationRole';

/** Route needs `:agencyId` in its path and at least this agency role. */
export const RequireAgencyRole = (role: AgencyRole) => SetMetadata(MIN_AGENCY_ROLE, role);
/** Route needs `:locationId` in its path and at least this (effective) location role. */
export const RequireLocationRole = (role: LocationRole) => SetMetadata(MIN_LOCATION_ROLE, role);

/** The resolved tenant for this request, set by TenantGuard. */
export const Tenant = createParamDecorator((_: unknown, ctx: ExecutionContext): LocationAccess | AgencyAccess => {
  return ctx.switchToHttp().getRequest().tenant;
});
