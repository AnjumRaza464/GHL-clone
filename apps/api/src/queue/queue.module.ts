import { BullModule } from '@nestjs/bullmq';
import { Global, Module } from '@nestjs/common';
import { env } from '../config/env';
import { SystemProcessor, SYSTEM_QUEUE } from './system.processor';

/**
 * Background jobs (BullMQ on Redis). Later steps register their own queues here:
 * `automation` (Step 8), `campaigns` (Step 9), `webhooks`, ...
 */
@Global()
@Module({
  imports: [
    BullModule.forRoot({ connection: { url: env().REDIS_URL } }),
    BullModule.registerQueue({ name: SYSTEM_QUEUE }),
  ],
  providers: [SystemProcessor],
  exports: [BullModule],
})
export class QueueModule {}
