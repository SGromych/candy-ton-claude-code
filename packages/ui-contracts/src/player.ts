// GET /v1/me
export interface MeResponse {
  id: string;
  telegramUserId: string;
  username: string | null;
  firstName: string;
  lastName: string | null;
  avatarUrl: string | null;
  bestScore: number;
  totalGames: number;
  totalWins: number;
  createdAt: string;
}

// GET /v1/me/stats
export interface PlayerStatsResponse {
  bestScore: number;
  totalGames: number;
  totalWins: number;
  avgScore: number;
  currentStreak: number;
}
