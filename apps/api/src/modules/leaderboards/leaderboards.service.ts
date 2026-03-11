import type { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';
import {
  type PeriodType,
  buildPeriodKey,
} from '../../domain/entities/leaderboard-entry.entity.js';
import { leaderboardSortedSetKey } from '../../jobs/aggregate-leaderboard.worker.js';

// ---------------------------------------------------------------------------
// Response interfaces
// ---------------------------------------------------------------------------

export interface LeaderboardEntryDTO {
  rank: number;
  playerId: string;
  displayName: string;
  score: number;
}

export interface LeaderboardResponse {
  period: PeriodType;
  entries: LeaderboardEntryDTO[];
  me: { rank: number | null; score: number } | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CACHE_TTL_SECONDS = 30;

function cacheKey(periodType: PeriodType, periodKey: string, limit: number, offset: number): string {
  return `lb:${periodType}:${periodKey}:${limit}:${offset}`;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class LeaderboardService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly redis: Redis | null = null,
  ) {}

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  async getGlobalLeaderboard(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<LeaderboardResponse> {
    return this.getLeaderboard('global', userId, limit, offset);
  }

  async getWeeklyLeaderboard(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<LeaderboardResponse> {
    return this.getLeaderboard('weekly', userId, limit, offset);
  }

  /**
   * Upsert leaderboard entries after a game finishes.
   * Called from game-sessions service inside the same transaction.
   */
  async updateLeaderboardOnFinish(
    tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
    userId: string,
    score: number,
    now: Date,
  ): Promise<number | null> {
    // 1. Upsert global entry
    await this.upsertEntry(tx, 'global', 'all', userId, score);

    // 2. Upsert weekly entry
    const weekKey = buildPeriodKey('weekly', now);
    await this.upsertEntry(tx, 'weekly', weekKey, userId, score);

    // 3. Invalidate page cache + update sorted sets
    if (this.redis) {
      const pipeline = this.redis.pipeline();

      // Invalidate page-level cache
      const keys = await this.redis.keys('lb:*');
      const pageKeys = keys.filter((k) => !k.startsWith('lb:zset:'));
      if (pageKeys.length > 0) {
        pipeline.del(...pageKeys);
      }

      // Update sorted sets inline (so rank is fresh immediately)
      const globalZKey = leaderboardSortedSetKey('global', 'all');
      pipeline.zadd(globalZKey, score, userId);
      const weeklyZKey = leaderboardSortedSetKey('weekly', weekKey);
      pipeline.zadd(weeklyZKey, score, userId);

      await pipeline.exec();
    }

    // 4. Compute global rank — prefer Redis sorted set if available
    if (this.redis) {
      const zKey = leaderboardSortedSetKey('global', 'all');
      // ZREVRANK returns 0-based index (highest score = rank 0)
      const rank = await this.redis.zrevrank(zKey, userId);
      if (rank !== null) {
        return rank + 1;
      }
    }

    // Fallback to DB-based rank
    const globalRank = await this.computeRank(tx, 'global', 'all', userId);
    return globalRank;
  }

  // -------------------------------------------------------------------------
  // Internal
  // -------------------------------------------------------------------------

  private async getLeaderboard(
    periodType: PeriodType,
    userId: string,
    limit: number,
    offset: number,
  ): Promise<LeaderboardResponse> {
    const periodKey = buildPeriodKey(periodType, new Date());

    // Try cache
    if (this.redis) {
      const cached = await this.redis.get(cacheKey(periodType, periodKey, limit, offset));
      if (cached) {
        const parsed = JSON.parse(cached) as { entries: LeaderboardEntryDTO[] };
        const me = await this.getMyPosition(periodType, periodKey, userId);
        return { period: periodType, entries: parsed.entries, me };
      }
    }

    // Query DB — rank users by bestScore descending
    const entries = await this.queryEntries(periodType, periodKey, limit, offset);

    // Cache result
    if (this.redis) {
      await this.redis.set(
        cacheKey(periodType, periodKey, limit, offset),
        JSON.stringify({ entries }),
        'EX',
        CACHE_TTL_SECONDS,
      );
    }

    const me = await this.getMyPosition(periodType, periodKey, userId);

    return { period: periodType, entries, me };
  }

  private async queryEntries(
    periodType: PeriodType,
    periodKey: string,
    limit: number,
    offset: number,
  ): Promise<LeaderboardEntryDTO[]> {
    if (periodType === 'global') {
      // Global leaderboard: query User table directly (bestScore is the source of truth)
      const users = await this.prisma.user.findMany({
        where: { bestScore: { gt: 0 }, isBlocked: false },
        orderBy: { bestScore: 'desc' },
        take: limit,
        skip: offset,
        select: {
          id: true,
          firstName: true,
          username: true,
          bestScore: true,
        },
      });

      return users.map((u, i) => ({
        rank: offset + i + 1,
        playerId: u.id,
        displayName: u.username ?? u.firstName,
        score: u.bestScore,
      }));
    }

    // Weekly: query LeaderboardEntry table
    const entries = await this.prisma.leaderboardEntry.findMany({
      where: { periodType, periodKey },
      orderBy: { bestScore: 'desc' },
      take: limit,
      skip: offset,
      include: {
        user: {
          select: { id: true, firstName: true, username: true },
        },
      },
    });

    return entries.map((e, i) => ({
      rank: offset + i + 1,
      playerId: e.userId,
      displayName: e.user.username ?? e.user.firstName,
      score: e.bestScore,
    }));
  }

  private async getMyPosition(
    periodType: PeriodType,
    periodKey: string,
    userId: string,
  ): Promise<{ rank: number | null; score: number } | null> {
    // Try Redis sorted set first
    if (this.redis) {
      const zKey = leaderboardSortedSetKey(periodType, periodKey);
      const [rank, scoreStr] = await Promise.all([
        this.redis.zrevrank(zKey, userId),
        this.redis.zscore(zKey, userId),
      ]);
      if (rank !== null && scoreStr !== null) {
        return { rank: rank + 1, score: Number(scoreStr) };
      }
    }

    // Fallback to DB
    if (periodType === 'global') {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { bestScore: true },
      });
      if (!user || user.bestScore === 0) {
        return null;
      }
      const above = await this.prisma.user.count({
        where: {
          bestScore: { gt: user.bestScore },
          isBlocked: false,
        },
      });
      return { rank: above + 1, score: user.bestScore };
    }

    // Weekly fallback
    const entry = await this.prisma.leaderboardEntry.findUnique({
      where: {
        periodType_periodKey_userId: { periodType, periodKey, userId },
      },
    });
    if (!entry) {
      return null;
    }
    const above = await this.prisma.leaderboardEntry.count({
      where: {
        periodType,
        periodKey,
        bestScore: { gt: entry.bestScore },
      },
    });
    return { rank: above + 1, score: entry.bestScore };
  }

  private async upsertEntry(
    tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
    periodType: PeriodType,
    periodKey: string,
    userId: string,
    score: number,
  ): Promise<void> {
    const existing = await (tx as unknown as PrismaClient).leaderboardEntry.findUnique({
      where: {
        periodType_periodKey_userId: { periodType, periodKey, userId },
      },
    });

    if (!existing) {
      await (tx as unknown as PrismaClient).leaderboardEntry.create({
        data: {
          periodType,
          periodKey,
          userId,
          bestScore: score,
          rank: 0, // Rank is computed on read
        },
      });
    } else if (score > existing.bestScore) {
      await (tx as unknown as PrismaClient).leaderboardEntry.update({
        where: { id: existing.id },
        data: { bestScore: score },
      });
    }
  }

  private async computeRank(
    tx: Parameters<Parameters<PrismaClient['$transaction']>[0]>[0],
    periodType: PeriodType,
    periodKey: string,
    userId: string,
  ): Promise<number | null> {
    if (periodType === 'global') {
      const user = await (tx as unknown as PrismaClient).user.findUnique({
        where: { id: userId },
        select: { bestScore: true },
      });
      if (!user || user.bestScore === 0) {
        return null;
      }
      const above = await (tx as unknown as PrismaClient).user.count({
        where: {
          bestScore: { gt: user.bestScore },
          isBlocked: false,
        },
      });
      return above + 1;
    }

    const entry = await (tx as unknown as PrismaClient).leaderboardEntry.findUnique({
      where: {
        periodType_periodKey_userId: { periodType, periodKey, userId },
      },
    });
    if (!entry) {
      return null;
    }
    const above = await (tx as unknown as PrismaClient).leaderboardEntry.count({
      where: {
        periodType,
        periodKey,
        bestScore: { gt: entry.bestScore },
      },
    });
    return above + 1;
  }
}
