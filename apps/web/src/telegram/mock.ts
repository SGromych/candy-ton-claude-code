// Dev-mode mock values for running outside the real Telegram shell.
// Returns safe defaults so the app doesn't crash during local development.

import type { TelegramContext, LaunchData, ThemeColors } from './types';

export function buildMockContext(): TelegramContext {
  return {
    initDataRaw: '',
    platform: 'web',
    user: null,
    isMock: true,
  };
}

export function buildMockLaunchData(): LaunchData {
  return {
    initDataRaw: '',
    platform: 'web',
    version: '0.0.0',
    user: null,
  };
}

export function buildMockThemeColors(): ThemeColors {
  return {
    bgColor: '#1a1a2e',
    textColor: '#eaeaea',
    hintColor: '#999999',
    buttonColor: '#e94560',
    buttonTextColor: '#ffffff',
    secondaryBgColor: '#16213e',
    headerBgColor: '#0f3460',
    isDark: true,
  };
}
