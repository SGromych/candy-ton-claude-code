import { z } from 'zod';

// POST /v1/auth/telegram
export const AuthTelegramRequestSchema = z.object({
  initDataRaw: z.string().min(1),
  platform: z.enum(['ios', 'android', 'tdesktop', 'web', 'unknown']),
  appVersion: z.string(),
});

export type AuthTelegramRequest = z.infer<typeof AuthTelegramRequestSchema>;

export interface PlayerProfile {
  id: string;
  telegramUserId: string;
  username: string | null;
  firstName: string;
  bestScore: number;
  totalGames: number;
}

export interface AuthTelegramResponse {
  accessToken: string;
  expiresIn: number;
  player: PlayerProfile;
  featureFlags: Record<string, boolean>;
}
