// Worker: cleanup-expired-sessions
// Marks active game sessions as expired when their TTL has passed.
// Runs on a repeatable schedule (every 5 minutes by default).

import { Worker } from 'bullmq';
import type { Job, ConnectionOptions } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import type { Logger } from 'pino';
import { QUEUE_NAMES, type CleanupExpiredSessionsJobData } from './queue.js';

const DEFAULT_BATCH_SIZE = 100;

export function createCleanupExpiredSessionsWorker(
  connection: ConnectionOptions,
  prisma: PrismaClient,
  logger: Logger,
): Worker<CleanupExpiredSessionsJobData> {
  const worker = new Worker<CleanupExpiredSessionsJobData>(
    QUEUE_NAMES.CLEANUP_EXPIRED_SESSIONS,
    async (job: Job<CleanupExpiredSessionsJobData>) => {
      const batchSize = job.data.batchSize || DEFAULT_BATCH_SIZE;
      const log = logger.child({ job: job.name, jobId: job.id });

      const now = new Date();

      // Find expired active sessions
      const expired = await prisma.gameSession.findMany({
        where: {
          sessionStatus: 'active',
          expiresAt: { lt: now },
        },
        select: { id: true },
        take: batchSize,
      });

      if (expired.length === 0) {
        log.info('No expired sessions found');
        return;
      }

      const ids = expired.map((s) => s.id);

      const result = await prisma.gameSession.updateMany({
        where: { id: { in: ids } },
        data: {
          sessionStatus: 'expired',
          submitStatus: 'rejected',
          verificationStatus: 'skipped',
          finishedAt: now,
        },
      });

      log.info({ count: result.count }, 'Expired sessions cleaned up');
    },
    {
      connection,
      concurrency: 1, // single-threaded cleanup is sufficient
    },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'cleanup-expired-sessions job failed');
  });

  return worker;
}
