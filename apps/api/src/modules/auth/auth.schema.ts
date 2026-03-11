// JSON Schemas for auth module — used by Fastify route validation and Swagger

export const authTelegramBodySchema = {
  type: 'object',
  required: ['initDataRaw', 'platform', 'appVersion'],
  properties: {
    initDataRaw: { type: 'string', minLength: 1 },
    platform: {
      type: 'string',
      enum: ['ios', 'android', 'tdesktop', 'web', 'unknown'],
    },
    appVersion: { type: 'string', minLength: 1 },
  },
} as const;

export const authTelegramUserSchema = {
  type: 'object',
  required: ['id', 'telegramUserId', 'firstName', 'isPremium', 'bestScore', 'totalGames', 'createdAt'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    telegramUserId: { type: 'string' },
    username: { type: 'string', nullable: true },
    firstName: { type: 'string' },
    lastName: { type: 'string', nullable: true },
    avatarUrl: { type: 'string', nullable: true },
    isPremium: { type: 'boolean' },
    bestScore: { type: 'integer' },
    totalGames: { type: 'integer' },
    createdAt: { type: 'string', format: 'date-time' },
  },
} as const;

export const featureFlagsSchema = {
  type: 'object',
  required: ['soundEnabled', 'hapticsEnabled', 'leaderboardEnabled'],
  properties: {
    soundEnabled: { type: 'boolean' },
    hapticsEnabled: { type: 'boolean' },
    leaderboardEnabled: { type: 'boolean' },
  },
} as const;

export const authTelegramResponseSchema = {
  type: 'object',
  required: ['accessToken', 'expiresIn', 'user', 'featureFlags'],
  properties: {
    accessToken: { type: 'string' },
    expiresIn: { type: 'integer' },
    user: authTelegramUserSchema,
    featureFlags: featureFlagsSchema,
  },
} as const;

// TypeScript types inferred from the schemas

export interface AuthTelegramBody {
  initDataRaw: string;
  platform: 'ios' | 'android' | 'tdesktop' | 'web' | 'unknown';
  appVersion: string;
}

export interface AuthTelegramUser {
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
  user: AuthTelegramUser;
  featureFlags: FeatureFlags;
}
