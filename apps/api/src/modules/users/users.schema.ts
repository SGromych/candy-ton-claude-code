export const meResponseSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    telegramUserId: { type: 'string' },
    username: { type: ['string', 'null'] },
    firstName: { type: 'string' },
    lastName: { type: ['string', 'null'] },
    avatarUrl: { type: ['string', 'null'] },
    bestScore: { type: 'integer' },
    totalGames: { type: 'integer' },
    totalWins: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const playerStatsResponseSchema = {
  type: 'object',
  properties: {
    bestScore: { type: 'integer' },
    totalGames: { type: 'integer' },
    totalWins: { type: 'integer' },
    avgScore: { type: 'number' },
    currentStreak: { type: 'integer' },
  },
} as const;
