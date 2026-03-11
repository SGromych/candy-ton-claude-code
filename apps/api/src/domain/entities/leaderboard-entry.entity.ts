import type { LeaderboardEntry as PrismaLeaderboardEntry } from '@prisma/client';

export type LeaderboardEntry = PrismaLeaderboardEntry;

/**
 * Leaderboard period types.
 *
 *   global  → all-time best scores across all players
 *   weekly  → best scores within the current ISO week
 *   friends → social leaderboard (post-MVP)
 */
export type PeriodType = 'global' | 'weekly' | 'friends';

/**
 * Period key format:
 *   global  → 'all'
 *   weekly  → ISO week string, e.g. '2026-W10'
 */
export function buildPeriodKey(periodType: PeriodType, date: Date): string {
  if (periodType === 'global') {
    return 'all';
  }

  if (periodType === 'weekly') {
    const year = date.getUTCFullYear();
    const weekNumber = getISOWeekNumber(date);
    return `${year}-W${String(weekNumber).padStart(2, '0')}`;
  }

  return 'all';
}

function getISOWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export interface UpsertLeaderboardEntryInput {
  periodType: PeriodType;
  periodKey: string;
  userId: string;
  bestScore: number;
}
