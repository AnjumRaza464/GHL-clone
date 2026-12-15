import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { createPrismaClient, scopeToLocation, type PrismaClient } from '@orbitly/db';
import { env } from '../config/env';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  readonly client: PrismaClient = createPrismaClient(env().DATABASE_URL);

  /** A client locked to one location. Use for every tenant-scoped model. */
  forLocation(locationId: string) {
    return scopeToLocation(this.client, locationId);
  }

  async onModuleDestroy() {
    await this.client.$disconnect();
  }
}
