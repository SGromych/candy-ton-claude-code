// Authentication service — calls POST /v1/auth/telegram and stores result.

import { request } from './apiClient';
import { gameStore, DEV_MOCK_USER, DEV_FEATURE_FLAGS } from '../../store/gameStore';
import type { AuthTelegramResponse, AuthTelegramPlatform } from '../../types/api';

/** The backend accepts a limited set of platform values. */
function normalizePlatform(platform: string): AuthTelegramPlatform {
  const allowed: AuthTelegramPlatform[] = [
    'ios',
    'android',
    'tdesktop',
    'web',
    'unknown',
  ];
  return (allowed as string[]).includes(platform)
    ? (platform as AuthTelegramPlatform)
    : 'unknown';
}

/**
 * Authenticate with the backend using Telegram initData.
 * On success, populates gameStore with token, user, featureFlags.
 */
export async function authenticate(
  initDataRaw: string,
  platform: string,
  appVersion: string,
): Promise<void> {
  const body = {
    initDataRaw,
    platform: normalizePlatform(platform),
    appVersion,
  };

  const res = await request<AuthTelegramResponse>('POST', '/v1/auth/telegram', {
    body,
    skipAuth: true,
  });

  gameStore.token = res.accessToken;
  gameStore.tokenExpiresAt = Date.now() + res.expiresIn * 1000;
  gameStore.user = res.user;
  gameStore.featureFlags = res.featureFlags;
  gameStore.isDevMode = false;
}

/**
 * Populate gameStore with mock data for dev mode.
 * Called when auth is skipped (no real Telegram environment).
 */
export function setDevModeAuth(): void {
  gameStore.token = null;
  gameStore.tokenExpiresAt = null;
  gameStore.user = DEV_MOCK_USER;
  gameStore.featureFlags = DEV_FEATURE_FLAGS;
  gameStore.isDevMode = true;
}
