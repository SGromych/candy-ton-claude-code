import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GameSessionService } from './game-sessions.service.js';
import type { ScoreSubmissionPayload } from '../../domain/entities/score-submission.entity.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const USER_ID = 'user-uuid-001';
const SESSION_ID = 'session-uuid-001';

function makeFakeSession(overrides?: Record<string, unknown>) {
  return {
    id: SESSION_ID,
    userId: USER_ID,
    seed: 'test-seed-uuid',
    sessionStatus: 'active',
    submitStatus: 'pending',
    verificationStatus: 'pending',
    boardConfigVersion: '1.0',
    rulesVersion: '1.0',
    movesLimit: 20,
    targetScore: 3000,
    startedAt: new Date('2026-03-10T00:00:00Z'),
    expiresAt: new Date(Date.now() + 600_000), // 10 min from now (not expired)
    finishedAt: null,
    finalScore: null,
    movesUsed: null,
    win: null,
    ...overrides,
  };
}

const FAKE_USER_DB = {
  id: USER_ID,
  bestScore: 500,
  totalGames: 10,
  totalWins: 5,
};

function buildMockTx() {
  return {
    gameSession: {
      update: vi.fn().mockResolvedValue({}),
    },
    scoreSubmission: {
      create: vi.fn().mockResolvedValue({ id: 'submission-uuid-001' }),
    },
    user: {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ bestScore: FAKE_USER_DB.bestScore }),
      findUnique: vi.fn().mockResolvedValue({ bestScore: FAKE_USER_DB.bestScore }),
      update: vi.fn().mockResolvedValue({ ...FAKE_USER_DB, bestScore: 2500, totalGames: 11 }),
      count: vi.fn().mockResolvedValue(0),
    },
    leaderboardEntry: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({ id: 'lb-entry-001' }),
      update: vi.fn().mockResolvedValue({ id: 'lb-entry-001' }),
      count: vi.fn().mockResolvedValue(0),
    },
  };
}

function buildMockPrisma(sessionOverrides?: Record<string, unknown>) {
  const tx = buildMockTx();
  return {
    prisma: {
      gameSession: {
        create: vi.fn().mockResolvedValue(makeFakeSession()),
        findUnique: vi.fn().mockResolvedValue(makeFakeSession(sessionOverrides)),
      },
      $transaction: vi.fn().mockImplementation(async (fn: (t: unknown) => Promise<unknown>) => {
        return fn(tx);
      }),
    },
    tx,
  };
}

function buildPayload(overrides?: Partial<ScoreSubmissionPayload>): ScoreSubmissionPayload {
  return {
    finalScore: 2500,
    movesUsed: 18,
    win: true,
    durationMs: 120000,
    moveTrace: [{ from: [0, 0], to: [0, 1], t: 1000 }],
    clientMeta: { appVersion: '1.0.0' },
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests — createSession
// ---------------------------------------------------------------------------

describe('GameSessionService.createSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates a game session and returns seed + rules', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    const result = await service.createSession(USER_ID);

    expect(result.gameSessionId).toBe(SESSION_ID);
    expect(result.seed).toBe('test-seed-uuid');
    expect(result.rules.boardRows).toBe(8);
    expect(result.rules.boardCols).toBe(8);
    expect(result.rules.movesLimit).toBe(20);
    expect(result.rules.targetScore).toBe(3000);
    expect(result.rules.tileTypes).toBe(6);
    expect(result.expiresAt).toBeDefined();
  });

  it('creates session with correct DB fields', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await service.createSession(USER_ID);

    expect(prisma.gameSession.create).toHaveBeenCalledOnce();
    const data = prisma.gameSession.create.mock.calls[0][0].data;
    expect(data.userId).toBe(USER_ID);
    expect(data.sessionStatus).toBe('active');
    expect(data.submitStatus).toBe('pending');
    expect(data.movesLimit).toBe(20);
    expect(data.targetScore).toBe(3000);
    expect(typeof data.seed).toBe('string');
    expect(data.seed.length).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// Tests — finishSession
// ---------------------------------------------------------------------------

describe('GameSessionService.finishSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('accepts a valid submission and updates user stats', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    const result = await service.finishSession(SESSION_ID, USER_ID, buildPayload());

    expect(result.accepted).toBe(true);
    expect(result.bestScoreUpdated).toBe(true);
    expect(result.bestScore).toBe(2500);
  });

  it('runs all DB operations in a single transaction', async () => {
    const { prisma, tx } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await service.finishSession(SESSION_ID, USER_ID, buildPayload());

    expect(prisma.$transaction).toHaveBeenCalledOnce();
    expect(tx.gameSession.update).toHaveBeenCalledOnce();
    expect(tx.scoreSubmission.create).toHaveBeenCalledOnce();
    expect(tx.user.findUniqueOrThrow).toHaveBeenCalledOnce();
    expect(tx.user.update).toHaveBeenCalledOnce();
  });

  it('rejects when session not found', async () => {
    const { prisma } = buildMockPrisma();
    prisma.gameSession.findUnique.mockResolvedValue(null);
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload()),
    ).rejects.toMatchObject({
      code: 'SESSION_NOT_FOUND',
      statusCode: 404,
    });
  });

  it('rejects when session belongs to another user', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, 'other-user-id', buildPayload()),
    ).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
      statusCode: 403,
    });
  });

  it('rejects when session is already finished (finish only once)', async () => {
    const { prisma } = buildMockPrisma({ sessionStatus: 'finished' });
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload()),
    ).rejects.toMatchObject({
      code: 'SESSION_NOT_ACTIVE',
      statusCode: 409,
    });
  });

  it('rejects when session has expired', async () => {
    const { prisma } = buildMockPrisma({
      expiresAt: new Date('2020-01-01T00:00:00Z'),
    });
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload()),
    ).rejects.toMatchObject({
      code: 'SESSION_EXPIRED',
      statusCode: 410,
    });
  });

  it('rejects negative score', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload({ finalScore: -1 })),
    ).rejects.toMatchObject({
      code: 'INVALID_SCORE',
    });
  });

  it('rejects movesUsed exceeding limit', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload({ movesUsed: 21 })),
    ).rejects.toMatchObject({
      code: 'INVALID_MOVES',
    });
  });

  it('rejects negative movesUsed', async () => {
    const { prisma } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await expect(
      service.finishSession(SESSION_ID, USER_ID, buildPayload({ movesUsed: -1 })),
    ).rejects.toMatchObject({
      code: 'INVALID_MOVES',
    });
  });

  it('does not update bestScore when score is lower', async () => {
    const { prisma, tx } = buildMockPrisma();
    tx.user.update.mockResolvedValue({ ...FAKE_USER_DB, totalGames: 11 });
    const service = new GameSessionService(prisma as never);

    const result = await service.finishSession(
      SESSION_ID,
      USER_ID,
      buildPayload({ finalScore: 100 }),
    );

    expect(result.bestScoreUpdated).toBe(false);
    expect(result.bestScore).toBe(500);
  });

  it('does not update bestScore when score equals current best', async () => {
    const { prisma, tx } = buildMockPrisma();
    tx.user.update.mockResolvedValue({ ...FAKE_USER_DB, totalGames: 11 });
    const service = new GameSessionService(prisma as never);

    const result = await service.finishSession(
      SESSION_ID,
      USER_ID,
      buildPayload({ finalScore: 500 }),
    );

    expect(result.bestScoreUpdated).toBe(false);
  });

  it('increments totalWins only on win', async () => {
    const { prisma, tx } = buildMockPrisma();
    tx.user.update.mockResolvedValue({ ...FAKE_USER_DB, totalGames: 11 });
    const service = new GameSessionService(prisma as never);

    await service.finishSession(
      SESSION_ID,
      USER_ID,
      buildPayload({ win: false, finalScore: 100 }),
    );

    const updateCall = tx.user.update.mock.calls[0][0].data;
    expect(updateCall.totalGames).toEqual({ increment: 1 });
    expect(updateCall.totalWins).toBeUndefined();
  });

  it('creates ScoreSubmission with correct payload', async () => {
    const { prisma, tx } = buildMockPrisma();
    const service = new GameSessionService(prisma as never);

    await service.finishSession(SESSION_ID, USER_ID, buildPayload());

    expect(tx.scoreSubmission.create).toHaveBeenCalledOnce();
    const data = tx.scoreSubmission.create.mock.calls[0][0].data;
    expect(data.gameSessionId).toBe(SESSION_ID);
    expect(data.userId).toBe(USER_ID);
    expect(data.score).toBe(2500);
  });
});
