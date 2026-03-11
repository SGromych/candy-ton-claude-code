import type { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  validateInitData,
  TelegramAuthError,
} from '../../lib/telegram/validateInitData.js';
import type { AuthTelegramBody, AuthTelegramResponse } from './auth.schema.js';

// Number of seconds in 7 days — used for both AuthSession expiresAt and JWT expiresIn response.
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 604800

export class AuthService {
  private readonly prisma: PrismaClient;
  private readonly jwtSign: (payload: object) => string;

  constructor(prisma: PrismaClient, jwtSign: (payload: object) => string) {
    this.prisma = prisma;
    this.jwtSign = jwtSign;
  }

  async authenticateTelegram(
    body: AuthTelegramBody,
    botToken: string,
  ): Promise<AuthTelegramResponse> {
    // Step 1 — Validate Telegram initData server-side (throws TelegramAuthError on any failure).
    const initData = validateInitData(body.initDataRaw, botToken);

    const telegramUserIdStr = String(initData.userId);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000);

    // Step 2 — Upsert user in DB by telegramUserId.
    const user = await this.prisma.user.upsert({
      where: { telegramUserId: telegramUserIdStr },
      create: {
        telegramUserId: telegramUserIdStr,
        firstName: initData.firstName,
        ...(initData.username !== undefined && { username: initData.username }),
        ...(initData.lastName !== undefined && { lastName: initData.lastName }),
        ...(initData.photoUrl !== undefined && { avatarUrl: initData.photoUrl }),
        ...(initData.languageCode !== undefined && { languageCode: initData.languageCode }),
        lastSeenAt: now,
      },
      update: {
        firstName: initData.firstName,
        ...(initData.username !== undefined && { username: initData.username }),
        ...(initData.lastName !== undefined && { lastName: initData.lastName }),
        ...(initData.photoUrl !== undefined && { avatarUrl: initData.photoUrl }),
        ...(initData.languageCode !== undefined && { languageCode: initData.languageCode }),
        lastSeenAt: now,
      },
    });

    // Step 3 — Generate a unique token ID for this session (used as JWT jti).
    const tokenId = randomUUID();

    // Step 4 — Create an AuthSession record in DB.
    const authSession = await this.prisma.authSession.create({
      data: {
        userId: user.id,
        tokenId,
        expiresAt,
        platform: body.platform,
        appVersion: body.appVersion,
      },
    });

    // Step 5 — Sign the JWT. The payload carries sub (user DB id) and sessionId + jti.
    const accessToken = this.jwtSign({
      sub: user.id,
      sessionId: authSession.id,
      jti: tokenId,
    });

    return {
      accessToken,
      expiresIn: SESSION_TTL_SECONDS,
      user: {
        id: user.id,
        telegramUserId: user.telegramUserId,
        ...(user.username !== null && user.username !== undefined && { username: user.username }),
        firstName: user.firstName,
        ...(user.lastName !== null && user.lastName !== undefined && { lastName: user.lastName }),
        ...(user.avatarUrl !== null && user.avatarUrl !== undefined && { avatarUrl: user.avatarUrl }),
        isPremium: initData.isPremium ?? false,
        bestScore: user.bestScore,
        totalGames: user.totalGames,
        createdAt: user.createdAt.toISOString(),
      },
      featureFlags: {
        soundEnabled: true,
        hapticsEnabled: true,
        leaderboardEnabled: true,
      },
    };
  }
}

// Re-export TelegramAuthError so the controller does not need a second import path.
export { TelegramAuthError };
