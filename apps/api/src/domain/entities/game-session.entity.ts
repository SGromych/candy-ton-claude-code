import type { GameSession as PrismaGameSession } from '@prisma/client';

export type GameSession = PrismaGameSession;

/**
 * Lifecycle states of a game session.
 *
 *   active   → the player is playing
 *   finished → player submitted result (win or lose)
 *   expired  → session TTL exceeded without submission
 *   abandoned → player left without submitting
 */
export type SessionStatus = 'active' | 'finished' | 'expired' | 'abandoned';

/**
 * Submit status of a game session.
 *
 *   pending  → not yet submitted
 *   submitted → result received by server
 *   accepted → result passed sanity checks
 *   rejected → result failed sanity checks
 */
export type SubmitStatus = 'pending' | 'submitted' | 'accepted' | 'rejected';

/**
 * Anti-cheat verification status.
 *
 *   pending  → not yet run
 *   accepted → passed verification
 *   rejected → failed verification
 *   skipped  → not applicable (e.g. loss with 0 score)
 */
export type VerificationStatus = 'pending' | 'accepted' | 'rejected' | 'skipped';

/** Static rules config for classic mode */
export const CLASSIC_RULES = {
  boardRows: 8,
  boardCols: 8,
  movesLimit: 20,
  targetScore: 3000,
  tileTypes: 6,
  boardConfigVersion: '1.0',
  rulesVersion: '1.0',
} as const;

export interface GameRules {
  boardRows: number;
  boardCols: number;
  movesLimit: number;
  targetScore: number;
  tileTypes: number;
}

export interface CreateGameSessionInput {
  userId: string;
  seed: string;
  expiresAt: Date;
  movesLimit: number;
  targetScore: number;
  boardConfigVersion: string;
  rulesVersion: string;
}
