// Leaderboard API service — fetch leaderboard data from backend.

import { request } from './apiClient';
import type { LeaderboardResponse } from '../../types/api';

export async function fetchGlobalLeaderboard(
  limit = 50,
  offset = 0,
): Promise<LeaderboardResponse> {
  return request<LeaderboardResponse>(
    'GET',
    `/v1/leaderboard/global?limit=${limit}&offset=${offset}`,
  );
}

export async function fetchWeeklyLeaderboard(
  limit = 50,
  offset = 0,
): Promise<LeaderboardResponse> {
  return request<LeaderboardResponse>(
    'GET',
    `/v1/leaderboard/weekly?limit=${limit}&offset=${offset}`,
  );
}
