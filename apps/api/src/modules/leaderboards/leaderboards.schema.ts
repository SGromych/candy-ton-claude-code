export const leaderboardEntrySchema = {
  type: 'object',
  properties: {
    rank: { type: 'integer' },
    playerId: { type: 'string', format: 'uuid' },
    displayName: { type: 'string' },
    score: { type: 'integer' },
  },
} as const;

export const leaderboardResponseSchema = {
  type: 'object',
  properties: {
    period: { type: 'string', enum: ['global', 'weekly', 'friends'] },
    entries: {
      type: 'array',
      items: leaderboardEntrySchema,
    },
    me: {
      type: ['object', 'null'],
      properties: {
        rank: { type: ['integer', 'null'] },
        score: { type: 'integer' },
      },
    },
  },
} as const;

export const leaderboardQuerySchema = {
  type: 'object',
  properties: {
    limit: { type: ['integer', 'string'] },
    offset: { type: ['integer', 'string'] },
  },
} as const;
