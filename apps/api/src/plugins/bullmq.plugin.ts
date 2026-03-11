// BullMQ plugin — registers workers and schedules repeatable jobs.

import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import type { Worker } from 'bullmq';
import { config } from '../config/env.js';
import {
  QUEUE_NAMES,
  getQueue,
  closeAllQueues,
  type CleanupExpiredSessionsJobData,
  type AggregateLeaderboardJobData,
} from '../jobs/index.js';
import { createVerifyScoreWorker } from '../jobs/verify-score.worker.js';
import { createCleanupExpiredSessionsWorker } from '../jobs/cleanup-expired-sessions.worker.js';
import { createAggregateLeaderboardWorker } from '../jobs/aggregate-leaderboard.worker.js';

const bullmqPlugin: FastifyPluginAsync = async (fastify) => {
  const connection = { url: config.redis.url };
  const workers: Worker[] = [];

  // ── Workers ──────────────────────────────────────────────────────────────
  workers.push(
    createVerifyScoreWorker(connection, fastify.prisma, fastify.log as never),
    createCleanupExpiredSessionsWorker(connection, fastify.prisma, fastify.log as never),
    createAggregateLeaderboardWorker(connection, fastify.prisma, fastify.redis, fastify.log as never),
  );

  // ── Repeatable schedules ─────────────────────────────────────────────────

  // Cleanup expired sessions every 5 minutes
  const cleanupQueue = getQueue<CleanupExpiredSessionsJobData>(
    QUEUE_NAMES.CLEANUP_EXPIRED_SESSIONS,
    connection,
  );
  await cleanupQueue.upsertJobScheduler(
    'cleanup-expired-sessions-scheduler',
    { every: 5 * 60 * 1000 },
    { name: 'cleanup-expired-sessions', data: { batchSize: 100 } },
  );

  // Aggregate global leaderboard every 2 minutes
  const aggregateQueue = getQueue<AggregateLeaderboardJobData>(
    QUEUE_NAMES.AGGREGATE_LEADERBOARD,
    connection,
  );
  await aggregateQueue.upsertJobScheduler(
    'aggregate-global-scheduler',
    { every: 2 * 60 * 1000 },
    { name: 'aggregate-global', data: { periodType: 'global' } },
  );
  await aggregateQueue.upsertJobScheduler(
    'aggregate-weekly-scheduler',
    { every: 2 * 60 * 1000 },
    { name: 'aggregate-weekly', data: { periodType: 'weekly' } },
  );

  fastify.log.info('BullMQ workers and schedulers registered');

  // ── Graceful shutdown ────────────────────────────────────────────────────
  fastify.addHook('onClose', async () => {
    await Promise.all(workers.map((w) => w.close()));
    await closeAllQueues();
    fastify.log.info('BullMQ workers and queues closed');
  });
};

export default fp(bullmqPlugin, {
  name: 'bullmq',
  dependencies: ['prisma', 'redis'],
});
