export type LeaderboardPeriod = 'global' | 'weekly' | 'friends';

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  score: number;
}

export interface LeaderboardResponse {
  period: LeaderboardPeriod;
  entries: LeaderboardEntry[];
  me: {
    rank: number | null;
    score: number;
  } | null;
}
