import { describe, it, expect, vi, beforeEach } from 'vitest';
import { LeaderboardService } from './leaderboards.service.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const USER_ID = 'user-uuid-001';

const FAKE_USERS = [
  { id: 'user-1', firstName: 'Alpha', username: 'alpha', bestScore: 9000 },
  { id: 'user-2', firstName: 'Beta', username: 'beta', bestScore: 7500 },
  { id: 'user-3', firstName: 'Gamma', username: null, bestScore: 5000 },
  { id: 'user-4', firstName: 'Delta', username: 'delta', bestScore: 3000 },
  { id: USER_ID, firstName: 'Player', username: 'player', bestScore: 4000 },
];

function buildMockPrisma() {
  return {
    user: {
      findMany: vi.fn().mockResolvedValue(
        [...FAKE_USERS]
          .sort((a, b) => b.bestScore - a.bestScore)
          .map((u) => ({
            id: u.id,
            firstName: u.firstName,
            username: u.username,
            bestScore: u.bestScore,
          })),
      ),
      findUnique: vi.fn().mockImplementation(({ where }: { where: { id: string } }) => {
        const user = FAKE_USERS.find((u) => u.id === where.id);
        if (!user) {
          return Promise.resolve(null);
        }
        return Promise.resolve({ bestScore: user.bestScore });
      }),
      count: vi.fn().mockImplementation(({ where }: { where: { bestScore: { gt: number } } }) => {
        const above = FAKE_USERS.filter((u) => u.bestScore > where.bestScore.gt);
        return Promise.resolve(above.length);
      }),
    },
    leaderboardEntry: {
      findMany: vi.fn().mockResolvedValue([]),
      findUnique: vi.fn().mockResolvedValue(null),
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockResolvedValue({ id: 'entry-1' }),
      update: vi.fn().mockResolvedValue({ id: 'entry-1' }),
    },
  };
}

// ---------------------------------------------------------------------------
// Tests — getGlobalLeaderboard
// ---------------------------------------------------------------------------

describe('LeaderboardService.getGlobalLeaderboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns entries sorted by bestScore descending', async () => {
    const prisma = buildMockPrisma();
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getGlobalLeaderboard(USER_ID, 50, 0);

    expect(result.period).toBe('global');
    expect(result.entries.length).toBe(5);
    expect(result.entries[0].score).toBe(9000);
    expect(result.entries[0].rank).toBe(1);
    expect(result.entries[0].displayName).toBe('alpha');
    expect(result.entries[4].rank).toBe(5);
  });

  it('uses firstName when username is null', async () => {
    const prisma = buildMockPrisma();
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getGlobalLeaderboard(USER_ID, 50, 0);

    const gamma = result.entries.find((e) => e.playerId === 'user-3');
    expect(gamma?.displayName).toBe('Gamma');
  });

  it('includes user own rank in "me" field', async () => {
    const prisma = buildMockPrisma();
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getGlobalLeaderboard(USER_ID, 50, 0);

    expect(result.me).not.toBeNull();
    // Player has bestScore 4000. Users with higher: Alpha(9000), Beta(7500), Gamma(5000) = 3
    // So rank = 3 + 1 = 4
    expect(result.me!.rank).toBe(4);
    expect(result.me!.score).toBe(4000);
  });

  it('returns me=null when user has no score', async () => {
    const prisma = buildMockPrisma();
    prisma.user.findUnique.mockResolvedValue({ bestScore: 0 });
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getGlobalLeaderboard('no-score-user', 50, 0);

    expect(result.me).toBeNull();
  });

  it('passes limit and offset to query', async () => {
    const prisma = buildMockPrisma();
    const service = new LeaderboardService(prisma as never, null);

    await service.getGlobalLeaderboard(USER_ID, 10, 5);

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        take: 10,
        skip: 5,
      }),
    );
  });

  it('offsets rank numbers correctly', async () => {
    const prisma = buildMockPrisma();
    prisma.user.findMany.mockResolvedValue([
      { id: 'user-4', firstName: 'Delta', username: 'delta', bestScore: 3000 },
    ]);
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getGlobalLeaderboard(USER_ID, 1, 3);

    expect(result.entries[0].rank).toBe(4);
  });
});

// ---------------------------------------------------------------------------
// Tests — getWeeklyLeaderboard
// ---------------------------------------------------------------------------

describe('LeaderboardService.getWeeklyLeaderboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns weekly entries from leaderboardEntry table', async () => {
    const prisma = buildMockPrisma();
    prisma.leaderboardEntry.findMany.mockResolvedValue([
      {
        id: 'e1', periodType: 'weekly', periodKey: '2026-W10',
        userId: 'user-1', bestScore: 8000, rank: 0,
        user: { id: 'user-1', firstName: 'Alpha', username: 'alpha' },
      },
      {
        id: 'e2', periodType: 'weekly', periodKey: '2026-W10',
        userId: 'user-2', bestScore: 6000, rank: 0,
        user: { id: 'user-2', firstName: 'Beta', username: null },
      },
    ]);
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getWeeklyLeaderboard(USER_ID, 50, 0);

    expect(result.period).toBe('weekly');
    expect(result.entries.length).toBe(2);
    expect(result.entries[0].score).toBe(8000);
    expect(result.entries[0].displayName).toBe('alpha');
    expect(result.entries[1].displayName).toBe('Beta');
  });

  it('returns me=null when user has no weekly entry', async () => {
    const prisma = buildMockPrisma();
    prisma.leaderboardEntry.findUnique.mockResolvedValue(null);
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getWeeklyLeaderboard(USER_ID, 50, 0);

    expect(result.me).toBeNull();
  });

  it('computes weekly rank from count of higher scores', async () => {
    const prisma = buildMockPrisma();
    prisma.leaderboardEntry.findUnique.mockResolvedValue({
      id: 'e1', periodType: 'weekly', periodKey: '2026-W10',
      userId: USER_ID, bestScore: 5000, rank: 0,
    });
    prisma.leaderboardEntry.count.mockResolvedValue(2); // 2 users above
    const service = new LeaderboardService(prisma as never, null);

    const result = await service.getWeeklyLeaderboard(USER_ID, 50, 0);

    expect(result.me).toEqual({ rank: 3, score: 5000 });
  });
});

// ---------------------------------------------------------------------------
// Tests — updateLeaderboardOnFinish
// ---------------------------------------------------------------------------

describe('LeaderboardService.updateLeaderboardOnFinish', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates new leaderboard entries when none exist', async () => {
    const prisma = buildMockPrisma();
    const tx = {
      leaderboardEntry: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'new-entry' }),
        update: vi.fn(),
        count: vi.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ bestScore: 5000 }),
        count: vi.fn().mockResolvedValue(2),
      },
    };
    const service = new LeaderboardService(prisma as never, null);

    const rank = await service.updateLeaderboardOnFinish(
      tx as never,
      USER_ID,
      5000,
      new Date('2026-03-11T00:00:00Z'),
    );

    // Should create 2 entries: global + weekly
    expect(tx.leaderboardEntry.create).toHaveBeenCalledTimes(2);
    expect(tx.leaderboardEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          periodType: 'global',
          periodKey: 'all',
          userId: USER_ID,
          bestScore: 5000,
        }),
      }),
    );
    expect(tx.leaderboardEntry.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          periodType: 'weekly',
          userId: USER_ID,
          bestScore: 5000,
        }),
      }),
    );
    // Rank: 2 users above + 1
    expect(rank).toBe(3);
  });

  it('updates existing entry when new score is higher', async () => {
    const prisma = buildMockPrisma();
    const tx = {
      leaderboardEntry: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'existing-entry',
          bestScore: 3000,
        }),
        update: vi.fn().mockResolvedValue({ id: 'existing-entry' }),
        create: vi.fn(),
        count: vi.fn().mockResolvedValue(1),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ bestScore: 5000 }),
        count: vi.fn().mockResolvedValue(1),
      },
    };
    const service = new LeaderboardService(prisma as never, null);

    await service.updateLeaderboardOnFinish(
      tx as never,
      USER_ID,
      5000,
      new Date('2026-03-11T00:00:00Z'),
    );

    // Should update both entries (global + weekly)
    expect(tx.leaderboardEntry.update).toHaveBeenCalledTimes(2);
    expect(tx.leaderboardEntry.create).not.toHaveBeenCalled();
  });

  it('does not update entry when score is lower', async () => {
    const prisma = buildMockPrisma();
    const tx = {
      leaderboardEntry: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'existing-entry',
          bestScore: 8000,
        }),
        update: vi.fn(),
        create: vi.fn(),
        count: vi.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ bestScore: 8000 }),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    const service = new LeaderboardService(prisma as never, null);

    await service.updateLeaderboardOnFinish(
      tx as never,
      USER_ID,
      5000,
      new Date('2026-03-11T00:00:00Z'),
    );

    expect(tx.leaderboardEntry.update).not.toHaveBeenCalled();
    expect(tx.leaderboardEntry.create).not.toHaveBeenCalled();
  });

  it('returns correct global rank', async () => {
    const prisma = buildMockPrisma();
    const tx = {
      leaderboardEntry: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'new' }),
        count: vi.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ bestScore: 10000 }),
        count: vi.fn().mockResolvedValue(0), // No one above
      },
    };
    const service = new LeaderboardService(prisma as never, null);

    const rank = await service.updateLeaderboardOnFinish(
      tx as never,
      USER_ID,
      10000,
      new Date(),
    );

    expect(rank).toBe(1); // Top player
  });
});

// ---------------------------------------------------------------------------
// Tests — Redis cache
// ---------------------------------------------------------------------------

describe('LeaderboardService with Redis cache', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function buildMockRedis(overrides: Record<string, unknown> = {}) {
    const mockPipeline = {
      del: vi.fn().mockReturnThis(),
      zadd: vi.fn().mockReturnThis(),
      expire: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([]),
    };
    return {
      get: vi.fn().mockResolvedValue(null),
      set: vi.fn().mockResolvedValue('OK'),
      keys: vi.fn().mockResolvedValue([]),
      del: vi.fn().mockResolvedValue(1),
      zrevrank: vi.fn().mockResolvedValue(null),
      zscore: vi.fn().mockResolvedValue(null),
      pipeline: vi.fn().mockReturnValue(mockPipeline),
      ...overrides,
    };
  }

  it('returns cached result when available', async () => {
    const prisma = buildMockPrisma();
    const cachedEntries = [
      { rank: 1, playerId: 'user-1', displayName: 'Alpha', score: 9000 },
    ];
    const redis = buildMockRedis({
      get: vi.fn().mockResolvedValue(JSON.stringify({ entries: cachedEntries })),
    });
    const service = new LeaderboardService(prisma as never, redis as never);

    const result = await service.getGlobalLeaderboard(USER_ID, 50, 0);

    expect(result.entries).toEqual(cachedEntries);
    expect(prisma.user.findMany).not.toHaveBeenCalled();
  });

  it('caches DB result on cache miss', async () => {
    const prisma = buildMockPrisma();
    const redis = buildMockRedis();
    const service = new LeaderboardService(prisma as never, redis as never);

    await service.getGlobalLeaderboard(USER_ID, 50, 0);

    expect(prisma.user.findMany).toHaveBeenCalledOnce();
    expect(redis.set).toHaveBeenCalledOnce();
    expect(redis.set).toHaveBeenCalledWith(
      expect.stringContaining('lb:global:all:50:0'),
      expect.any(String),
      'EX',
      30,
    );
  });

  it('invalidates cache on leaderboard update', async () => {
    const prisma = buildMockPrisma();
    const redis = buildMockRedis({
      keys: vi.fn().mockResolvedValue(['lb:global:all:50:0', 'lb:weekly:2026-W10:50:0']),
    });
    const tx = {
      leaderboardEntry: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'new' }),
        count: vi.fn().mockResolvedValue(0),
      },
      user: {
        findUnique: vi.fn().mockResolvedValue({ bestScore: 5000 }),
        count: vi.fn().mockResolvedValue(0),
      },
    };
    const service = new LeaderboardService(prisma as never, redis as never);

    await service.updateLeaderboardOnFinish(tx as never, USER_ID, 5000, new Date());

    expect(redis.keys).toHaveBeenCalledWith('lb:*');
    expect(redis.pipeline).toHaveBeenCalled();
  });
});
