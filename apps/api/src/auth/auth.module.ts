import { Global, Module } from '@nestjs/common';
import { TenancyModule } from '../tenancy/tenancy.module';
import { AuthController } from './auth.controller';
import { SupabaseJwtVerifier } from './supabase-jwt.verifier';

@Global()
@Module({
  imports: [TenancyModule],
  controllers: [AuthController],
  providers: [SupabaseJwtVerifier],
  exports: [SupabaseJwtVerifier],
})
export class AuthModule {}
