// Game session API service — start and finish game sessions via backend.

import { request } from './apiClient';
import { gameStore } from '../../store/gameStore';
import type {
  CreateGameSessionResponse,
  FinishGameSessionRequest,
  FinishGameSessionResponse,
} from '../../types/api';

/**
 * Start a new game session.
 * On success, stores sessionId in gameStore and returns session data.
 * Throws on network / API errors — caller should handle gracefully.
 */
export async function startSession(): Promise<CreateGameSessionResponse> {
  const res = await request<CreateGameSessionResponse>('POST', '/v1/game-sessions', {
    body: { mode: 'classic' },
  });

  gameStore.sessionId = res.gameSessionId;
  return res;
}

/**
 * Submit game result to backend.
 * On success, updates user bestScore in gameStore if it changed.
 * Throws on network / API errors — caller should handle gracefully.
 */
export async function finishSession(
  sessionId: string,
  payload: FinishGameSessionRequest,
): Promise<FinishGameSessionResponse> {
  const res = await request<FinishGameSessionResponse>(
    'POST',
    `/v1/game-sessions/${sessionId}/finish`,
    { body: payload },
  );

  // Update local user profile if bestScore changed
  if (res.bestScoreUpdated && gameStore.user) {
    gameStore.user = { ...gameStore.user, bestScore: res.bestScore };
  }
  if (gameStore.user) {
    gameStore.user = { ...gameStore.user, totalGames: gameStore.user.totalGames + 1 };
  }

  gameStore.sessionId = null;
  return res;
}
