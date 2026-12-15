import { Body, ConflictException, Controller, Get, Post } from '@nestjs/common';
import { onboardingSchema, type OnboardingInput } from '@orbitly/shared';
import { slugify } from '../common/slug';
import { ZodPipe } from '../common/zod.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { AccessService } from '../tenancy/access.service';
import { CurrentUser, type AuthUser } from './current-user.decorator';

/**
 * Sign-up, sign-in, sessions and password resets are handled by Supabase Auth in the web app.
 * The API only needs to know who the caller is (verified token) and what they may access.
 */
@Controller()
export class AuthController {
  constructor(private readonly prisma: PrismaService, private readonly access: AccessService) {}

  /** The signed-in user plus every agency and location they can open, with their roles. */
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.access.describeUser(user);
  }

  /** First run after sign-up: creates the profile, the agency (caller is OWNER) and a sub-account. */
  @Post('onboarding')
  async onboard(@CurrentUser() user: AuthUser, @Body(new ZodPipe(onboardingSchema)) body: OnboardingInput) {
    const db = this.prisma.client;
    const existing = await db.user.findUnique({ where: { id: user.sub }, include: { agencyMemberships: true } });
    if (existing && (existing.agencyMemberships.length > 0)) {
      throw new ConflictException('This account is already set up');
    }
    await db.$transaction(async (tx) => {
      await tx.user.upsert({
        where: { id: user.sub },
        update: { name: body.name },
        create: { id: user.sub, email: user.email, name: body.name },
      });
      const agency = await tx.agency.create({
        data: {
          name: body.agencyName,
          slug: slugify(body.agencyName),
          members: { create: { userId: user.sub, role: 'OWNER' } },
        },
      });
      const location = await tx.location.create({
        data: { agencyId: agency.id, name: body.locationName ?? body.agencyName },
      });
      await tx.auditLog.create({
        data: { agencyId: agency.id, locationId: location.id, actorId: user.sub, action: 'agency.created' },
      });
    });
    return this.access.describeUser(user);
  }
}
