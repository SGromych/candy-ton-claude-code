// Centralized BullMQ queue definitions.
// All queues share the same Redis connection from the app config.

import { Queue } from 'bullmq';
import type { ConnectionOptions } from 'bullmq';

// ---------------------------------------------------------------------------
// Queue names (single source of truth)
// ---------------------------------------------------------------------------

export const QUEUE_NAMES = {
  VERIFY_SCORE: 'verify-score',
  CLEANUP_EXPIRED_SESSIONS: 'cleanup-expired-sessions',
  AGGREGATE_LEADERBOARD: 'aggregate-leaderboard',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

// ---------------------------------------------------------------------------
// Job data types
// ---------------------------------------------------------------------------

export interface VerifyScoreJobData {
  gameSessionId: string;
  userId: string;
}

export interface CleanupExpiredSessionsJobData {
  batchSize: number;
}

export interface AggregateLeaderboardJobData {
  periodType: 'global' | 'weekly';
}

// ---------------------------------------------------------------------------
// Queue factory
// ---------------------------------------------------------------------------

const queues = new Map<string, Queue>();

export function getQueue<T extends object>(name: QueueName, connection: ConnectionOptions): Queue<T> {
  const existing = queues.get(name);
  if (existing) {
    return existing as Queue<T>;
  }

  const q = new Queue<T>(name, {
    connection,
    defaultJobOptions: {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { count: 500 },
      removeOnFail: { count: 1000 },
    },
  });

  queues.set(name, q);
  return q;
}

/** Gracefully close all queues. */
export async function closeAllQueues(): Promise<void> {
  const all = Array.from(queues.values());
  await Promise.all(all.map((q) => q.close()));
  queues.clear();
}
