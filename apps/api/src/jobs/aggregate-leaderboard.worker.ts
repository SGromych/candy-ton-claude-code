// Worker: aggregate-leaderboard
// Rebuilds the Redis sorted-set cache from the DB leaderboard data.
// Runs on a repeatable schedule (every 2 minutes by default).

import { Worker } from 'bullmq';
import type { Job, ConnectionOptions } from 'bullmq';
import type { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';
import type { Logger } from 'pino';
import { QUEUE_NAMES, type AggregateLeaderboardJobData } from './queue.js';
import { buildPeriodKey } from '../domain/entities/leaderboard-entry.entity.js';

/** Redis sorted set key for leaderboard ranking. */
export function leaderboardSortedSetKey(periodType: string, periodKey: string): string {
  return `lb:zset:${periodType}:${periodKey}`;
}

/** TTL for sorted set keys (10 minutes). */
const ZSET_TTL_SECONDS = 600;

export function createAggregateLeaderboardWorker(
  connection: ConnectionOptions,
  prisma: PrismaClient,
  redis: Redis,
  logger: Logger,
): Worker<AggregateLeaderboardJobData> {
  const worker = new Worker<AggregateLeaderboardJobData>(
    QUEUE_NAMES.AGGREGATE_LEADERBOARD,
    async (job: Job<AggregateLeaderboardJobData>) => {
      const { periodType } = job.data;
      const log = logger.child({ job: job.name, jobId: job.id, periodType });

      log.info('Aggregating leaderboard');

      if (periodType === 'global') {
        await aggregateGlobal(prisma, redis, log);
      } else {
        await aggregateWeekly(prisma, redis, log);
      }

      log.info('Leaderboard aggregation complete');
    },
    {
      connection,
      concurrency: 1,
    },
  );

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err }, 'aggregate-leaderboard job failed');
  });

  return worker;
}

// ---------------------------------------------------------------------------
// Aggregation strategies
// ---------------------------------------------------------------------------

async function aggregateGlobal(prisma: PrismaClient, redis: Redis, log: Logger): Promise<void> {
  const key = leaderboardSortedSetKey('global', 'all');

  // Fetch top 200 users by bestScore
  const users = await prisma.user.findMany({
    where: { bestScore: { gt: 0 }, isBlocked: false },
    orderBy: { bestScore: 'desc' },
    take: 200,
    select: { id: true, bestScore: true },
  });

  if (users.length === 0) {
    log.info('No users with scores, skipping');
    return;
  }

  // Rebuild sorted set atomically via pipeline
  const pipeline = redis.pipeline();
  pipeline.del(key);
  for (const u of users) {
    pipeline.zadd(key, u.bestScore, u.id);
  }
  pipeline.expire(key, ZSET_TTL_SECONDS);
  await pipeline.exec();

  log.info({ count: users.length }, 'Global leaderboard sorted set rebuilt');
}

async function aggregateWeekly(prisma: PrismaClient, redis: Redis, log: Logger): Promise<void> {
  const periodKey = buildPeriodKey('weekly', new Date());
  const key = leaderboardSortedSetKey('weekly', periodKey);

  const entries = await prisma.leaderboardEntry.findMany({
    where: { periodType: 'weekly', periodKey },
    orderBy: { bestScore: 'desc' },
    take: 200,
    select: { userId: true, bestScore: true },
  });

  if (entries.length === 0) {
    log.info('No weekly entries, skipping');
    return;
  }

  const pipeline = redis.pipeline();
  pipeline.del(key);
  for (const e of entries) {
    pipeline.zadd(key, e.bestScore, e.userId);
  }
  pipeline.expire(key, ZSET_TTL_SECONDS);
  await pipeline.exec();

  log.info({ count: entries.length }, 'Weekly leaderboard sorted set rebuilt');
}
