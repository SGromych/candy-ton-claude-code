// Telegram init sequence — the single entry point for the telegram layer.
// Detects environment, initialises all SDK modules, returns TelegramContext.

import { isTMA } from '@tma.js/sdk';
import type { TelegramContext } from './types';
import { buildMockContext } from './mock';
import { captureLaunchParams } from './launchParams';
import { initTheme } from './theme';
import { initViewportModule } from './viewport';
import { initBackButtonModule } from './backButton';
import { initSwipeBehaviorModule } from './swipeBehavior';
import { initHapticsModule } from './haptics';

/**
 * Initialise the entire Telegram integration layer.
 *
 * In a real Telegram shell: inits all SDK components, captures launch params.
 * Outside Telegram (dev mode): returns a mock context, all module methods are no-ops.
 */
export async function initTelegram(): Promise<TelegramContext> {
  const isTelegramEnv = await isTMA();

  if (!isTelegramEnv) {
    console.warn('[telegram] Not inside Telegram — using dev mock.');
    const mock = true;

    // Still capture mock launch data so getLaunchData() doesn't throw.
    captureLaunchParams(mock);
    initTheme(mock);
    await initViewportModule(mock);
    initBackButtonModule(mock);
    initSwipeBehaviorModule(mock);
    initHapticsModule(mock);

    return buildMockContext();
  }

  // Real Telegram environment — init all modules.
  const launchData = captureLaunchParams(false);
  initTheme(false);
  await initViewportModule(false);
  initBackButtonModule(false);
  initSwipeBehaviorModule(false);
  initHapticsModule(false);

  return {
    initDataRaw: launchData.initDataRaw,
    platform: launchData.platform,
    user: launchData.user,
    isMock: false,
  };
}
