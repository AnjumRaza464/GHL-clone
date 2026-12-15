import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { agencyRoleAtLeast, locationRoleAtLeast, type AgencyRole, type LocationRole } from '@orbitly/shared';
import { AccessService } from './access.service';
import { MIN_AGENCY_ROLE, MIN_LOCATION_ROLE } from './decorators';

/**
 * Global guard (runs after JwtAuthGuard). Any route with `:locationId` or `:agencyId` in its path
 * is checked against the user's memberships, whether or not it declares a minimum role, so a new
 * controller cannot forget tenant isolation. The resolved access is put on `req.tenant`.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly access: AccessService, private readonly reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    if (!req.user) return true; // public route
    const targets = [ctx.getHandler(), ctx.getClass()];
    const { locationId, agencyId } = req.params ?? {};

    if (locationId) {
      const access = await this.access.locationAccess(req.user.sub, locationId);
      const min = this.reflector.getAllAndOverride<LocationRole>(MIN_LOCATION_ROLE, targets);
      if (min && !locationRoleAtLeast(access.role, min)) throw new ForbiddenException('Insufficient location role');
      const minAgency = this.reflector.getAllAndOverride<AgencyRole>(MIN_AGENCY_ROLE, targets);
      if (minAgency && !agencyRoleAtLeast(access.agencyRole, minAgency)) throw new ForbiddenException('Insufficient agency role');
      req.tenant = access;
    } else if (agencyId) {
      const access = await this.access.agencyAccess(req.user.sub, agencyId);
      const min = this.reflector.getAllAndOverride<AgencyRole>(MIN_AGENCY_ROLE, targets);
      if (min && !agencyRoleAtLeast(access.role, min)) throw new ForbiddenException('Insufficient agency role');
      req.tenant = access;
    }
    return true;
  }
}
