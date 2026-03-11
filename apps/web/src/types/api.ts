// API response types for apps/web.
// These mirror the interfaces defined in apps/api/src/modules/auth/auth.schema.ts.
// Keep in sync manually — do not import from apps/api to preserve boundary rules.

export interface AuthUser {
  id: string;
  telegramUserId: string;
  username?: string;
  firstName: string;
  lastName?: string;
  avatarUrl?: string;
  isPremium: boolean;
  bestScore: number;
  totalGames: number;
  createdAt: string;
}

export interface FeatureFlags {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  leaderboardEnabled: boolean;
}

export interface AuthTelegramResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
  featureFlags: FeatureFlags;
}

export type AuthTelegramPlatform =
  | 'ios'
  | 'android'
  | 'tdesktop'
  | 'web'
  | 'unknown';

// ---------------------------------------------------------------------------
// Game Sessions
// ---------------------------------------------------------------------------

export interface CreateGameSessionResponse {
  gameSessionId: string;
  seed: string;
  rules: {
    boardRows: number;
    boardCols: number;
    movesLimit: number;
    targetScore: number;
    tileTypes: number;
  };
  expiresAt: string;
}

export interface FinishGameSessionRequest {
  finalScore: number;
  movesUsed: number;
  win: boolean;
  durationMs: number;
  moveTrace: Array<{ from: [number, number]; to: [number, number]; t: number }>;
  clientMeta: { appVersion: string; viewport?: string };
}

// ---------------------------------------------------------------------------
// Leaderboard
// ---------------------------------------------------------------------------

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  score: number;
}

export interface LeaderboardResponse {
  period: 'global' | 'weekly' | 'friends';
  entries: LeaderboardEntry[];
  me: { rank: number | null; score: number } | null;
}

// ---------------------------------------------------------------------------
// Game Sessions (continued)
// ---------------------------------------------------------------------------

export interface FinishGameSessionResponse {
  accepted: boolean;
  bestScoreUpdated: boolean;
  bestScore: number;
  rankInfo: {
    globalRank: number | null;
  };
}
