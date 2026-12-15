import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { effectiveLocationRole, type AgencyRole, type AuthUser, type LocationRole, type MeResponse } from '@orbitly/shared';
import { PrismaService } from '../prisma/prisma.service';

export interface LocationAccess {
  agencyId: string;
  locationId: string;
  agencyRole: AgencyRole | null;
  /** Effective role: agency OWNER/ADMIN count as location ADMIN. */
  role: LocationRole;
}

export interface AgencyAccess {
  agencyId: string;
  role: AgencyRole;
}

/**
 * The single place that answers "may this user touch this tenant?". Guards call it on every
 * request so a role change or removal takes effect immediately (tokens carry no tenant claims).
 */
@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async agencyAccess(userId: string, agencyId: string): Promise<AgencyAccess> {
    const m = await this.prisma.client.agencyMember.findUnique({
      where: { agencyId_userId: { agencyId, userId } },
    });
    // 404 rather than 403 so tenant ids cannot be probed.
    if (!m) throw new NotFoundException('Agency not found');
    return { agencyId, role: m.role };
  }

  async locationAccess(userId: string, locationId: string): Promise<LocationAccess> {
    const location = await this.prisma.client.location.findFirst({
      where: { id: locationId, deletedAt: null },
      select: {
        id: true,
        agencyId: true,
        members: { where: { userId }, select: { role: true } },
        agency: { select: { members: { where: { userId }, select: { role: true } } } },
      },
    });
    if (!location) throw new NotFoundException('Location not found');
    const agencyRole = location.agency.members[0]?.role ?? null;
    const role = effectiveLocationRole(agencyRole, location.members[0]?.role);
    if (!role) throw new NotFoundException('Location not found');
    return { agencyId: location.agencyId, locationId, agencyRole, role };
  }

  assert(cond: boolean, message = 'You do not have permission to do this'): asserts cond {
    if (!cond) throw new ForbiddenException(message);
  }

  async describeUser(auth: AuthUser): Promise<MeResponse> {
    const user = await this.prisma.client.user.findUnique({
      where: { id: auth.sub },
      select: {
        id: true,
        email: true,
        name: true,
        agencyMemberships: { select: { role: true, agency: { select: { id: true, name: true } } } },
        locationMemberships: {
          where: { location: { deletedAt: null } },
          select: { role: true, location: { select: { id: true, name: true, agencyId: true } } },
        },
      },
    });
    if (!user) {
      return { onboarded: false, user: { id: auth.sub, email: auth.email, name: '' }, agencies: [], locations: [] };
    }

    const agencyRoles = new Map(user.agencyMemberships.map((m) => [m.agency.id, m.role] as const));
    const adminAgencyIds = user.agencyMemberships
      .filter((m) => effectiveLocationRole(m.role, null))
      .map((m) => m.agency.id);
    const agencyLocations = adminAgencyIds.length
      ? await this.prisma.client.location.findMany({
          where: { agencyId: { in: adminAgencyIds }, deletedAt: null },
          select: { id: true, name: true, agencyId: true },
          orderBy: { createdAt: 'asc' },
        })
      : [];

    const locations = new Map<string, MeResponse['locations'][number]>();
    for (const l of agencyLocations) locations.set(l.id, { ...l, role: 'ADMIN' });
    for (const m of user.locationMemberships) {
      if (!locations.has(m.location.id)) {
        const role = effectiveLocationRole(agencyRoles.get(m.location.agencyId), m.role)!;
        locations.set(m.location.id, { ...m.location, role });
      }
    }

    const agencies = new Map<string, MeResponse['agencies'][number]>();
    for (const m of user.agencyMemberships) agencies.set(m.agency.id, { ...m.agency, role: m.role });
    // Location-only users still need their agency's name (for branding) but get no agency role.
    const missing = [...locations.values()].map((l) => l.agencyId).filter((id) => !agencies.has(id));
    if (missing.length) {
      const rows = await this.prisma.client.agency.findMany({ where: { id: { in: missing } }, select: { id: true, name: true } });
      for (const a of rows) agencies.set(a.id, { ...a, role: null });
    }

    return {
      onboarded: user.agencyMemberships.length > 0 || user.locationMemberships.length > 0,
      user: { id: user.id, email: user.email, name: user.name },
      agencies: [...agencies.values()],
      locations: [...locations.values()],
    };
  }
}
