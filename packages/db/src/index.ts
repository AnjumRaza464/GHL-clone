export * from '../generated/prisma/client';
export { createPrismaClient } from './client';
export { scopeToLocation, TENANT_SCOPED_MODELS, TenantScopeError, type ScopedPrisma } from './tenant';
