// Fetches leaderboard data from the backend API.

import { env } from '../config/env.js';

interface LeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  score: number;
}

interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  me: { rank: number | null; score: number } | null;
}

export async function fetchGlobalLeaderboard(limit = 10): Promise<LeaderboardResponse> {
  const url = `${env.apiBaseUrl}/v1/leaderboard/global?limit=${limit}`;
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Leaderboard API returned ${res.status}`);
  }

  return res.json() as Promise<LeaderboardResponse>;
}

const MEDAL = ['🥇', '🥈', '🥉'];

export function formatLeaderboard(data: LeaderboardResponse): string {
  if (data.entries.length === 0) {
    return 'No entries yet. Be the first to play! 🎮';
  }

  const lines = data.entries.map((e) => {
    const medal = e.rank <= 3 ? MEDAL[e.rank - 1] : `${e.rank}.`;
    const name = e.displayName.length > 16
      ? e.displayName.slice(0, 15) + '\u2026'
      : e.displayName;
    return `${medal} ${name} — ${e.score}`;
  });

  return `🏆 <b>Global Leaderboard</b>\n\n${lines.join('\n')}`;
}
