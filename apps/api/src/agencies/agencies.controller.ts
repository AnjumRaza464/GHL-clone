import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { env } from '../config/env';
import {
  createLocationSchema, inviteUserSchema,
  type CreateLocationInput, type InviteUserInput,
} from '@orbitly/shared';
import { CurrentUser, type AuthUser } from '../auth/current-user.decorator';
import { ZodPipe } from '../common/zod.pipe';
import { RequireAgencyRole, Tenant } from '../tenancy/decorators';
import type { AgencyAccess } from '../tenancy/access.service';
import { AgenciesService } from './agencies.service';

@Controller('agencies/:agencyId')
export class AgenciesController {
  constructor(private readonly agencies: AgenciesService) {}

  @Get()
  get(@Param('agencyId') agencyId: string, @Tenant() t: AgencyAccess) {
    return this.agencies.get(agencyId, t.role);
  }

  @Get('locations')
  @RequireAgencyRole('ADMIN')
  locations(@Param('agencyId') agencyId: string) {
    return this.agencies.listLocations(agencyId);
  }

  @Post('locations')
  @RequireAgencyRole('ADMIN')
  createLocation(
    @Param('agencyId') agencyId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(createLocationSchema)) body: CreateLocationInput,
  ) {
    return this.agencies.createLocation(agencyId, user.sub, body);
  }

  @Get('members')
  @RequireAgencyRole('ADMIN')
  members(@Param('agencyId') agencyId: string) {
    return this.agencies.listMembers(agencyId);
  }

  @Post('members')
  @RequireAgencyRole('ADMIN')
  addMember(
    @Param('agencyId') agencyId: string,
    @CurrentUser() user: AuthUser,
    @Body(new ZodPipe(inviteUserSchema)) body: InviteUserInput,
  ) {
    return this.agencies.addMember(agencyId, user.sub, body, `${env().WEB_ORIGIN.split(',')[0]}/auth/confirm`);
  }
}
