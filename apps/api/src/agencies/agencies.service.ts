import { BadRequestException, Injectable } from '@nestjs/common';
import type { AgencyRole, CreateLocationInput, InviteUserInput } from '@orbitly/shared';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseAdminService } from '../supabase/supabase-admin.service';

@Injectable()
export class AgenciesService {
  constructor(private readonly prisma: PrismaService, private readonly supabase: SupabaseAdminService) {}

  async get(agencyId: string, role: AgencyRole) {
    const agency = await this.prisma.client.agency.findUniqueOrThrow({
      where: { id: agencyId },
      select: { id: true, name: true, slug: true, brandName: true, logoUrl: true, createdAt: true },
    });
    return { ...agency, role };
  }

  listLocations(agencyId: string) {
    return this.prisma.client.location.findMany({
      where: { agencyId, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true, timezone: true, phone: true, website: true, createdAt: true, _count: { select: { members: true } } },
    });
  }

  async createLocation(agencyId: string, actorId: string, input: CreateLocationInput) {
    return this.prisma.client.$transaction(async (tx) => {
      const location = await tx.location.create({ data: { agencyId, ...input } });
      await tx.auditLog.create({
        data: { agencyId, locationId: location.id, actorId, action: 'location.created', meta: { name: location.name } },
      });
      return location;
    });
  }

  listMembers(agencyId: string) {
    return this.prisma.client.user.findMany({
      where: {
        OR: [
          { agencyMemberships: { some: { agencyId } } },
          { locationMemberships: { some: { location: { agencyId } } } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        agencyMemberships: { where: { agencyId }, select: { role: true } },
        locationMemberships: { where: { location: { agencyId } }, select: { role: true, locationId: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Grants agency and/or location roles. A new email gets a Supabase invite (they set their own
   * password from the link); an existing user simply gains the roles.
   */
  async addMember(agencyId: string, actorId: string, input: InviteUserInput, redirectTo?: string) {
    if (!input.agencyRole && input.locationRoles.length === 0) {
      throw new BadRequestException('Give the user an agency role or at least one location role');
    }
    const ids = input.locationRoles.map((r) => r.locationId);
    const owned = await this.prisma.client.location.count({ where: { id: { in: ids }, agencyId, deletedAt: null } });
    if (owned !== new Set(ids).size) throw new BadRequestException('Unknown location for this agency');

    let user = await this.prisma.client.user.findUnique({ where: { email: input.email } });
    if (!user) {
      const id = await this.supabase.inviteUser(input.email, input.name, redirectTo);
      user = await this.prisma.client.user.upsert({
        where: { id },
        update: {},
        create: { id, email: input.email, name: input.name },
      });
    }
    const userId = user.id;
    await this.prisma.client.$transaction(async (tx) => {
      if (input.agencyRole) {
        await tx.agencyMember.upsert({
          where: { agencyId_userId: { agencyId, userId } },
          update: { role: input.agencyRole },
          create: { agencyId, userId, role: input.agencyRole },
        });
      }
      for (const r of input.locationRoles) {
        await tx.locationMember.upsert({
          where: { locationId_userId: { locationId: r.locationId, userId } },
          update: { role: r.role },
          create: { locationId: r.locationId, userId, role: r.role },
        });
      }
      await tx.auditLog.create({ data: { agencyId, actorId, action: 'member.added', meta: { userId } } });
    });
    return { id: user.id, email: user.email, name: user.name };
  }
}
