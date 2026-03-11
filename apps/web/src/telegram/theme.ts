// Theme params — Telegram color scheme applied to the Mini App.
// Provides current colors and starts listening for live changes.

import { initThemeParams, type ThemeParams } from '@tma.js/sdk';
import type { ThemeColors } from './types';
import { buildMockThemeColors } from './mock';

let _theme: ThemeParams | null = null;
let _isMock = false;

export function initTheme(isMock: boolean): ThemeColors {
  if (isMock) {
    _isMock = true;
    return buildMockThemeColors();
  }

  const [themeParams] = initThemeParams();
  _theme = themeParams;
  _theme.listen();

  return snapshotColors(_theme);
}

/** Returns current theme colors. Safe to call any time after init. */
export function getThemeColors(): ThemeColors {
  if (_isMock) return buildMockThemeColors();
  if (_theme === null) {
    throw new Error('[telegram/theme] getThemeColors called before init.');
  }
  return snapshotColors(_theme);
}

function snapshotColors(tp: ThemeParams): ThemeColors {
  return {
    isDark: tp.isDark,
    ...(tp.bgColor !== undefined && { bgColor: tp.bgColor }),
    ...(tp.textColor !== undefined && { textColor: tp.textColor }),
    ...(tp.hintColor !== undefined && { hintColor: tp.hintColor }),
    ...(tp.linkColor !== undefined && { linkColor: tp.linkColor }),
    ...(tp.buttonColor !== undefined && { buttonColor: tp.buttonColor }),
    ...(tp.buttonTextColor !== undefined && {
      buttonTextColor: tp.buttonTextColor,
    }),
    ...(tp.secondaryBgColor !== undefined && {
      secondaryBgColor: tp.secondaryBgColor,
    }),
    ...(tp.headerBgColor !== undefined && { headerBgColor: tp.headerBgColor }),
    ...(tp.accentTextColor !== undefined && {
      accentTextColor: tp.accentTextColor,
    }),
    ...(tp.sectionBgColor !== undefined && {
      sectionBgColor: tp.sectionBgColor,
    }),
    ...(tp.sectionHeaderTextColor !== undefined && {
      sectionHeaderTextColor: tp.sectionHeaderTextColor,
    }),
  };
}
