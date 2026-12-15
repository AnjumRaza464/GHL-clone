import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { updateLocationSchema, type UpdateLocationInput } from '@orbitly/shared';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { PrismaService } from '../prisma/prisma.service';
import type { LocationAccess } from '../tenancy/access.service';
import { RequireLocationRole, Tenant } from '../tenancy/decorators';

/**
 * Template for every later sub-account module: routes live under /locations/:locationId/...,
 * TenantGuard has already checked access, and data is read through prisma.forLocation().
 */
@Controller('locations/:locationId')
export class LocationsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async get(@Param('locationId') locationId: string, @Tenant() t: LocationAccess) {
    const location = await this.prisma.client.location.findUniqueOrThrow({
      where: { id: locationId },
      select: { id: true, agencyId: true, name: true, timezone: true, phone: true, website: true, createdAt: true },
    });
    return { ...location, role: t.role };
  }

  @Patch()
  @RequireLocationRole('ADMIN')
  async update(
    @Param('locationId') locationId: string,
    @Tenant() t: LocationAccess,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(updateLocationSchema)) body: UpdateLocationInput,
  ) {
    const updated = await this.prisma.client.location.update({ where: { id: locationId }, data: body });
    await this.prisma.forLocation(locationId).auditLog.create({
      data: { agencyId: t.agencyId, actorId: user.sub, action: 'location.updated', meta: body },
    });
    return updated;
  }

  @Get('activity')
  @RequireLocationRole('ADMIN')
  activity(@Param('locationId') locationId: string) {
    // forLocation() adds `locationId` to the filter: this cannot return another tenant's rows.
    return this.prisma.forLocation(locationId).auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  }
}
