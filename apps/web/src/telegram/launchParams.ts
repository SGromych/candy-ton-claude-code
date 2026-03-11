// Launch params — captured once at startup, read-only afterwards.
// Only this file and init.ts import from @tma.js/sdk.

import { retrieveLaunchParams } from '@tma.js/sdk';
import type { LaunchData, TelegramUser } from './types';
import { buildMockLaunchData } from './mock';

let _launchData: LaunchData | null = null;

/** Called once during init sequence — captures and stores launch params. */
export function captureLaunchParams(isMock: boolean): LaunchData {
  if (isMock) {
    _launchData = buildMockLaunchData();
    return _launchData;
  }

  const lp = retrieveLaunchParams();
  const sdkUser = lp.initData?.user ?? null;

  const user: TelegramUser | null = sdkUser
    ? {
        id: sdkUser.id,
        firstName: sdkUser.firstName,
        ...(sdkUser.lastName !== undefined && { lastName: sdkUser.lastName }),
        ...(sdkUser.username !== undefined && { username: sdkUser.username }),
        ...(sdkUser.isPremium !== undefined && {
          isPremium: sdkUser.isPremium,
        }),
        ...(sdkUser.languageCode !== undefined && {
          languageCode: sdkUser.languageCode,
        }),
        ...(sdkUser.photoUrl !== undefined && { photoUrl: sdkUser.photoUrl }),
      }
    : null;

  _launchData = {
    initDataRaw: lp.initDataRaw ?? '',
    platform: lp.platform,
    version: lp.version,
    ...(lp.startParam !== undefined && { startParam: lp.startParam }),
    user,
  };

  return _launchData;
}

/** Returns previously captured launch params. Throws if called before init. */
export function getLaunchData(): LaunchData {
  if (_launchData === null) {
    throw new Error('[telegram/launchParams] getLaunchData called before init.');
  }
  return _launchData;
}
