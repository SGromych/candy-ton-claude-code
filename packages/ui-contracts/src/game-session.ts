import { z } from 'zod';

// POST /v1/game-sessions
export const CreateGameSessionRequestSchema = z.object({
  mode: z.literal('classic'),
});

export type CreateGameSessionRequest = z.infer<typeof CreateGameSessionRequestSchema>;

export interface GameRules {
  boardRows: number;
  boardCols: number;
  movesLimit: number;
  targetScore: number;
  tileTypes: number;
}

export interface CreateGameSessionResponse {
  gameSessionId: string;
  seed: string;
  rules: GameRules;
  expiresAt: string;
}

// POST /v1/game-sessions/:id/finish
export const MoveTraceItemSchema = z.object({
  from: z.tuple([z.number(), z.number()]),
  to: z.tuple([z.number(), z.number()]),
  t: z.number(),
});

export const FinishGameSessionRequestSchema = z.object({
  finalScore: z.number().int().min(0),
  movesUsed: z.number().int().min(0),
  win: z.boolean(),
  durationMs: z.number().int().min(0),
  moveTrace: z.array(MoveTraceItemSchema),
  clientMeta: z.object({
    appVersion: z.string(),
    viewport: z.string().optional(),
  }),
});

export type FinishGameSessionRequest = z.infer<typeof FinishGameSessionRequestSchema>;

export interface FinishGameSessionResponse {
  accepted: boolean;
  bestScoreUpdated: boolean;
  bestScore: number;
  rankInfo: {
    globalRank: number | null;
  };
}

// GET /v1/game-sessions/:id
export interface GameSessionResponse {
  id: string;
  status: string;
  seed: string;
  rules: GameRules;
  startedAt: string;
  finishedAt: string | null;
  finalScore: number | null;
  win: boolean | null;
}
