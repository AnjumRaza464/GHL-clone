import { InjectQueue } from '@nestjs/bullmq';
import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Queue, QueueEvents } from 'bullmq';
import { Public } from '../auth/public.decorator';
import { env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { SYSTEM_QUEUE } from '../queue/system.processor';

@Public()
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService, @InjectQueue(SYSTEM_QUEUE) private readonly queue: Queue) {}

  @Get()
  async check() {
    const [db, redis] = await Promise.all([
      this.prisma.client.$queryRaw`SELECT 1`.then(() => 'up', () => 'down'),
      this.queue.getJobCounts().then(() => 'up', () => 'down'),
    ]);
    const body = { status: db === 'up' && redis === 'up' ? 'ok' : 'degraded', db, redis };
    if (body.status !== 'ok') throw new ServiceUnavailableException(body);
    return body;
  }

  /** Round-trips a job through Redis and the worker. */
  @Get('queue')
  async queueCheck() {
    const events = new QueueEvents(SYSTEM_QUEUE, { connection: { url: env().REDIS_URL } });
    try {
      await events.waitUntilReady();
      const job = await this.queue.add('ping', {}, { removeOnComplete: true, removeOnFail: true });
      return { status: 'ok', result: await job.waitUntilFinished(events, 5000) };
    } finally {
      await events.close();
    }
  }
}
