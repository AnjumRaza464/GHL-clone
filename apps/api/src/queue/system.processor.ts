import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';

export const SYSTEM_QUEUE = 'system';

/** Example worker: proves the queue pipeline works end to end (see GET /health/queue). */
@Processor(SYSTEM_QUEUE)
export class SystemProcessor extends WorkerHost {
  private readonly log = new Logger(SystemProcessor.name);

  async process(job: Job): Promise<unknown> {
    if (job.name === 'ping') return { pong: true, at: new Date().toISOString() };
    this.log.warn(`Unknown job ${job.name}`);
    return null;
  }
}
