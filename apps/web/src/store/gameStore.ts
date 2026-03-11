// Simple in-memory store — no external state library.
// One plain mutable object shared across the app.
// Scenes read from this; services write to this.

import type { AuthUser, FeatureFlags } from '../types/api';

interface GameState {
  /** JWT access token. Null before auth. */
  token: string | null;
  /** Token expiry timestamp (ms since epoch). Null before auth. */
  tokenExpiresAt: number | null;
  /** Authenticated player profile. Null before auth or in dev mock. */
  user: AuthUser | null;
  /** Server-sent feature flags. */
  featureFlags: FeatureFlags | null;
  /** Active game session id. Null outside gameplay. */
  sessionId: string | null;
  /** True when running in dev mode without real Telegram auth. */
  isDevMode: boolean;
}

export const gameStore: GameState = {
  token: null,
  tokenExpiresAt: null,
  user: null,
  featureFlags: null,
  sessionId: null,
  isDevMode: false,
};

/** True if the player has a valid (non-expired) access token. */
export function isAuthenticated(): boolean {
  if (gameStore.token === null || gameStore.tokenExpiresAt === null) {
    return false;
  }
  return Date.now() < gameStore.tokenExpiresAt;
}

/** Default feature flags for dev mode. */
export const DEV_FEATURE_FLAGS: FeatureFlags = {
  soundEnabled: true,
  hapticsEnabled: false,
  leaderboardEnabled: false,
};

/** Mock user for dev mode — allows scenes to render without null checks. */
export const DEV_MOCK_USER: AuthUser = {
  id: 'dev-local-user',
  telegramUserId: '0',
  firstName: 'Dev',
  isPremium: false,
  bestScore: 0,
  totalGames: 0,
  createdAt: new Date().toISOString(),
};
