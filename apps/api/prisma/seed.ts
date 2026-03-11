/**
 * Prisma seed script — 90s Match
 *
 * Usage:
 *   pnpm --filter api db:seed
 *
 * Seeds development data:
 *   - Feature flags placeholder (app_config in future)
 *   - Dev test user (only in development environment)
 *
 * In production: do NOT run seed. Seed is for local dev only.
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const env = process.env['NODE_ENV'] ?? 'development';

  console.log(`[seed] Running in ${env} mode`);

  if (env === 'production') {
    console.warn('[seed] Skipping seed in production environment');
    return;
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Dev test user
  // A placeholder user for local development without a real Telegram session.
  // ─────────────────────────────────────────────────────────────────────────
  const devUser = await prisma.user.upsert({
    where: { telegramUserId: '000000001' },
    update: {
      lastSeenAt: new Date(),
    },
    create: {
      telegramUserId: '000000001',
      username: 'dev_player',
      firstName: 'Dev',
      lastName: 'Player',
      languageCode: 'en',
      bestScore: 0,
      totalGames: 0,
      totalWins: 0,
    },
  });

  console.log(`[seed] Dev user upserted: ${devUser.id} (${devUser.username})`);

  // ─────────────────────────────────────────────────────────────────────────
  // Leaderboard placeholder entries (for UI smoke-testing)
  // ─────────────────────────────────────────────────────────────────────────
  const leaderboardSeeds = [
    { telegramUserId: '000000002', username: 'alpha_player', firstName: 'Alpha', bestScore: 8900 },
    { telegramUserId: '000000003', username: 'beta_player', firstName: 'Beta', bestScore: 7500 },
    { telegramUserId: '000000004', username: 'gamma_player', firstName: 'Gamma', bestScore: 6100 },
    { telegramUserId: '000000005', username: 'delta_player', firstName: 'Delta', bestScore: 4800 },
    { telegramUserId: '000000006', username: 'epsilon_player', firstName: 'Epsilon', bestScore: 3200 },
  ];

  for (const [index, seed] of leaderboardSeeds.entries()) {
    const user = await prisma.user.upsert({
      where: { telegramUserId: seed.telegramUserId },
      update: { bestScore: seed.bestScore },
      create: {
        telegramUserId: seed.telegramUserId,
        username: seed.username,
        firstName: seed.firstName,
        bestScore: seed.bestScore,
        totalGames: Math.floor(Math.random() * 50) + 10,
        totalWins: Math.floor(Math.random() * 20) + 1,
      },
    });

    await prisma.leaderboardEntry.upsert({
      where: {
        periodType_periodKey_userId: {
          periodType: 'global',
          periodKey: 'all',
          userId: user.id,
        },
      },
      update: {
        bestScore: seed.bestScore,
        rank: index + 1,
      },
      create: {
        periodType: 'global',
        periodKey: 'all',
        userId: user.id,
        bestScore: seed.bestScore,
        rank: index + 1,
      },
    });

    console.log(`[seed] Leaderboard entry: rank ${index + 1} — ${seed.username} (${seed.bestScore})`);
  }

  console.log('[seed] Done.');
}

main()
  .catch((err: unknown) => {
    console.error('[seed] Error:', err);
    process.exit(1);
  })
  .finally(() => {
    void prisma.$disconnect();
  });
