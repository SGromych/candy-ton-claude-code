// Telegram-related types for the facade layer.
// No @tma.js/sdk imports allowed here — these are our own shapes.

export interface TelegramUser {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  isPremium?: boolean;
  languageCode?: string;
  photoUrl?: string;
}

/** Stored launch parameters — captured once at startup. */
export interface LaunchData {
  initDataRaw: string;
  platform: string;
  version: string;
  startParam?: string;
  user: TelegramUser | null;
}

/** Subset of Telegram ThemeParams exposed to the app. */
export interface ThemeColors {
  bgColor?: string;
  textColor?: string;
  hintColor?: string;
  linkColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  secondaryBgColor?: string;
  headerBgColor?: string;
  accentTextColor?: string;
  sectionBgColor?: string;
  sectionHeaderTextColor?: string;
  isDark: boolean;
}

/** Result of the init sequence. */
export interface TelegramContext {
  initDataRaw: string;
  platform: string;
  user: TelegramUser | null;
  isMock: boolean;
}
