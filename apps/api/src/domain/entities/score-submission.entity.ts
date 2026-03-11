import type { ScoreSubmission as PrismaScoreSubmission } from '@prisma/client';

export type ScoreSubmission = PrismaScoreSubmission;

/** The client-submitted game result payload stored in payload_json */
export interface ScoreSubmissionPayload {
  finalScore: number;
  movesUsed: number;
  win: boolean;
  durationMs: number;
  moveTrace: MoveTraceItem[];
  clientMeta: {
    appVersion: string;
    viewport?: string;
  };
}

export interface MoveTraceItem {
  from: [number, number];
  to: [number, number];
  /** Milliseconds since game started */
  t: number;
}

export interface CreateScoreSubmissionInput {
  gameSessionId: string;
  userId: string;
  score: number;
  payload: ScoreSubmissionPayload;
}
