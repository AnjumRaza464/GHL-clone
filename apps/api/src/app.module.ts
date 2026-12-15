import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AgenciesModule } from './agencies/agencies.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt.guard';
import { HealthController } from './health/health.controller';
import { LocationsModule } from './locations/locations.module';
import { MediaController } from './media/media.controller';
import { SupabaseModule } from './supabase/supabase.module';
import { PrismaModule } from './prisma/prisma.module';
import { QueueModule } from './queue/queue.module';
import { TenancyModule } from './tenancy/tenancy.module';
import { TenantGuard } from './tenancy/tenant.guard';

@Module({
  imports: [PrismaModule, SupabaseModule, QueueModule, AuthModule, TenancyModule, AgenciesModule, LocationsModule],
  controllers: [HealthController, MediaController],
  // Global guards run in this order: authenticate, then check tenant access.
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
  ],
})
export class AppModule {}
