import type { PrismaClient } from '../generated/prisma/client';

/**
 * Models that carry a `locationId` column and must never be read or written across locations.
 * Later steps add their models here (Contact, Opportunity, Conversation, ...).
 */
export const TENANT_SCOPED_MODELS = new Set<string>(['AuditLog']);

const WHERE_OPS = new Set([
  'findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow', 'findMany',
  'update', 'updateMany', 'updateManyAndReturn', 'delete', 'deleteMany',
  'count', 'aggregate', 'groupBy', 'upsert',
]);
const CREATE_OPS = new Set(['create', 'createMany', 'createManyAndReturn']);

export class TenantScopeError extends Error {}

/**
 * Returns a Prisma client that is locked to one location: every query on a tenant-scoped model
 * gets `locationId` added to its filter, and every create gets it written in. Writing a different
 * locationId throws. Use this in every request handler that works on location data.
 */
export function scopeToLocation(prisma: PrismaClient, locationId: string) {
  if (!locationId) throw new TenantScopeError('locationId is required');
  return prisma.$extends({
    name: 'tenant-scope',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!model || !TENANT_SCOPED_MODELS.has(model)) return query(args);
          const a = (args ?? {}) as Record<string, any>;

          if (WHERE_OPS.has(operation)) a.where = scopeWhere(a.where, locationId);
          if (operation === 'upsert') {
            a.create = withLocation(a.create, locationId);
            assertSameLocation(a.update, locationId);
          }
          if (operation === 'update' || operation === 'updateMany' || operation === 'updateManyAndReturn') {
            assertSameLocation(a.data, locationId);
          }
          if (CREATE_OPS.has(operation)) {
            a.data = Array.isArray(a.data)
              ? a.data.map((d: Record<string, unknown>) => withLocation(d, locationId))
              : withLocation(a.data, locationId);
          }
          return query(a);
        },
      },
    },
  });
}

/** Forces `locationId`; a caller's own locationId filter is kept as an extra AND, never replaced. */
function scopeWhere(where: Record<string, any> | undefined, locationId: string) {
  const w = { ...(where ?? {}) };
  if ('locationId' in w && w.locationId !== locationId) {
    const and = w.AND === undefined ? [] : Array.isArray(w.AND) ? w.AND : [w.AND];
    w.AND = [...and, { locationId: w.locationId }];
  }
  w.locationId = locationId;
  return w;
}

function withLocation(data: Record<string, unknown> | undefined, locationId: string) {
  assertSameLocation(data, locationId);
  return { ...(data ?? {}), locationId };
}

function assertSameLocation(data: Record<string, unknown> | undefined, locationId: string) {
  if (data && 'locationId' in data && data.locationId !== locationId) {
    throw new TenantScopeError('Cross-location write blocked');
  }
}

export type ScopedPrisma = ReturnType<typeof scopeToLocation>;
