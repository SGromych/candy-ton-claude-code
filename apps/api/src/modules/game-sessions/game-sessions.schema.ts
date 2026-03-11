export const createGameSessionBodySchema = {
  type: 'object',
  required: ['mode'],
  properties: {
    mode: { type: 'string', enum: ['classic'] },
  },
} as const;

export const gameRulesSchema = {
  type: 'object',
  properties: {
    boardRows: { type: 'integer' },
    boardCols: { type: 'integer' },
    movesLimit: { type: 'integer' },
    targetScore: { type: 'integer' },
    tileTypes: { type: 'integer' },
  },
} as const;

export const createGameSessionResponseSchema = {
  type: 'object',
  properties: {
    gameSessionId: { type: 'string', format: 'uuid' },
    seed: { type: 'string' },
    rules: gameRulesSchema,
    expiresAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const moveTraceItemSchema = {
  type: 'object',
  required: ['from', 'to', 't'],
  properties: {
    from: { type: 'array', items: { type: 'integer' }, minItems: 2, maxItems: 2 },
    to: { type: 'array', items: { type: 'integer' }, minItems: 2, maxItems: 2 },
    t: { type: 'integer' },
  },
} as const;

export const finishGameSessionBodySchema = {
  type: 'object',
  required: ['finalScore', 'movesUsed', 'win', 'durationMs', 'moveTrace', 'clientMeta'],
  properties: {
    finalScore: { type: 'integer', minimum: 0 },
    movesUsed: { type: 'integer', minimum: 0 },
    win: { type: 'boolean' },
    durationMs: { type: 'integer', minimum: 0 },
    moveTrace: { type: 'array', items: moveTraceItemSchema },
    clientMeta: {
      type: 'object',
      required: ['appVersion'],
      properties: {
        appVersion: { type: 'string' },
        viewport: { type: 'string' },
      },
    },
  },
} as const;

export const finishGameSessionResponseSchema = {
  type: 'object',
  properties: {
    accepted: { type: 'boolean' },
    bestScoreUpdated: { type: 'boolean' },
    bestScore: { type: 'integer' },
    rankInfo: {
      type: 'object',
      properties: {
        globalRank: { type: ['integer', 'null'] },
      },
    },
  },
} as const;

export const getGameSessionParamsSchema = {
  type: 'object',
  required: ['id'],
  properties: {
    id: { type: 'string', format: 'uuid' },
  },
} as const;
