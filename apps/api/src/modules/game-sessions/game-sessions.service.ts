import type { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';
import type { ConnectionOptions } from 'bullmq';
import { randomUUID } from 'node:crypto';
import {
  CLASSIC_RULES,
  type SessionStatus,
  type SubmitStatus,
} from '../../domain/entities/game-session.entity.js';
import type { ScoreSubmissionPayload } from '../../domain/entities/score-submission.entity.js';
import { LeaderboardService } from '../leaderboards/leaderboards.service.js';
import { QUEUE_NAMES, getQueue, type VerifyScoreJobData } from '../../jobs/queue.js';

/** How long a game session stays active before expiring (10 minutes). */
const SESSION_TTL_MS = 10 * 60 * 1000;

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

export class GameSessionError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'GameSessionError';
  }
}

// ---------------------------------------------------------------------------
// Response interfaces
// ---------------------------------------------------------------------------

export interface CreateSessionResult {
  gameSessionId: string;
  seed: string;
  rules: {
    boardRows: number;
    boardCols: number;
    movesLimit: number;
    targetScore: number;
    tileTypes: number;
  };
  expiresAt: string;
}

export interface FinishSessionResult {
  accepted: boolean;
  bestScoreUpdated: boolean;
  bestScore: number;
  rankInfo: {
    globalRank: number | null;
  };
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class GameSessionService {
  private readonly leaderboardService: LeaderboardService;
  private readonly redisConnection: ConnectionOptions | null;

  constructor(
    private readonly prisma: PrismaClient,
    redis?: Redis | null,
  ) {
    this.leaderboardService = new LeaderboardService(prisma, redis ?? null);
    // Extract connection URL for BullMQ queue access
    this.redisConnection = redis ? { url: (redis.options as { url?: string }).url ?? 'redis://localhost:6379' } : null;
  }

  async createSession(userId: string): Promise<CreateSessionResult> {
    const seed = randomUUID();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

    const session = await this.prisma.gameSession.create({
      data: {
        userId,
        seed,
        sessionStatus: 'active' satisfies SessionStatus,
        submitStatus: 'pending' satisfies SubmitStatus,
        verificationStatus: 'pending',
        boardConfigVersion: CLASSIC_RULES.boardConfigVersion,
        rulesVersion: CLASSIC_RULES.rulesVersion,
        movesLimit: CLASSIC_RULES.movesLimit,
        targetScore: CLASSIC_RULES.targetScore,
        startedAt: now,
        expiresAt,
      },
    });

    return {
      gameSessionId: session.id,
      seed: session.seed,
      rules: {
        boardRows: CLASSIC_RULES.boardRows,
        boardCols: CLASSIC_RULES.boardCols,
        movesLimit: CLASSIC_RULES.movesLimit,
        targetScore: CLASSIC_RULES.targetScore,
        tileTypes: CLASSIC_RULES.tileTypes,
      },
      expiresAt: expiresAt.toISOString(),
    };
  }

  async finishSession(
    sessionId: string,
    userId: string,
    payload: ScoreSubmissionPayload,
  ): Promise<FinishSessionResult> {
    // 1. Fetch session
    const session = await this.prisma.gameSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new GameSessionError('Game session not found', 'SESSION_NOT_FOUND', 404);
    }

    // 2. Ownership check
    if (session.userId !== userId) {
      throw new GameSessionError('Session does not belong to this user', 'SESSION_FORBIDDEN', 403);
    }

    // 3. Session must be active
    if (session.sessionStatus !== 'active') {
      throw new GameSessionError(
        `Session is already ${session.sessionStatus}`,
        'SESSION_NOT_ACTIVE',
        409,
      );
    }

    // 4. Sanity checks
    if (payload.finalScore < 0) {
      throw new GameSessionError('Score must be >= 0', 'INVALID_SCORE');
    }

    if (payload.movesUsed < 0 || payload.movesUsed > session.movesLimit) {
      throw new GameSessionError(
        `movesUsed must be between 0 and ${session.movesLimit}`,
        'INVALID_MOVES',
      );
    }

    // 5. Check session expiry
    if (session.expiresAt < new Date()) {
      throw new GameSessionError('Session has expired', 'SESSION_EXPIRED', 410);
    }

    // 6. Persist everything in a single interactive transaction
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      // Update game session — score is accepted provisionally;
      // async verify-score job will confirm or reject.
      await tx.gameSession.update({
        where: { id: sessionId },
        data: {
          sessionStatus: 'finished' satisfies SessionStatus,
          submitStatus: 'accepted' satisfies SubmitStatus,
          verificationStatus: 'pending',
          finishedAt: now,
          finalScore: payload.finalScore,
          movesUsed: payload.movesUsed,
          win: payload.win,
        },
      });

      // Create score submission
      await tx.scoreSubmission.create({
        data: {
          gameSessionId: sessionId,
          userId,
          score: payload.finalScore,
          payloadJson: payload as object,
          receivedAt: now,
          acceptedAt: now,
        },
      });

      // Fetch current user for bestScore comparison
      const user = await tx.user.findUniqueOrThrow({
        where: { id: userId },
        select: { bestScore: true },
      });

      const bestScoreUpdated = payload.finalScore > user.bestScore;

      // Update user stats (inside the same transaction)
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          totalGames: { increment: 1 },
          ...(payload.win && { totalWins: { increment: 1 } }),
          ...(bestScoreUpdated && { bestScore: payload.finalScore }),
        },
      });

      // Update leaderboard entries
      const globalRank = await this.leaderboardService.updateLeaderboardOnFinish(
        tx,
        userId,
        payload.finalScore,
        now,
      );

      return { bestScoreUpdated, bestScore: updatedUser.bestScore, globalRank };
    });

    // Enqueue async verification job (fire-and-forget)
    if (this.redisConnection) {
      const queue = getQueue<VerifyScoreJobData>(QUEUE_NAMES.VERIFY_SCORE, this.redisConnection);
      await queue.add(
        'verify-score',
        { gameSessionId: sessionId, userId },
        { jobId: `verify:${sessionId}` }, // idempotent: same sessionId = same job
      );
    }

    return {
      accepted: true,
      bestScoreUpdated: result.bestScoreUpdated,
      bestScore: result.bestScore,
      rankInfo: {
        globalRank: result.globalRank,
      },
    };
  }
}
