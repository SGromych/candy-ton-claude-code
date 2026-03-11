// Telegram facade — public API for the rest of the app.
// Import from 'src/telegram' (this file), never from '@tma.js/sdk' directly.

// Init
export { initTelegram } from './init';

// Launch params
export { getLaunchData } from './launchParams';

// Theme
export { getThemeColors } from './theme';

// Viewport
export { expandViewport, getViewportSize } from './viewport';

// Back button
export { showBackButton, hideBackButton } from './backButton';

// Swipe / closing behavior
export { lockSwipeClose, unlockSwipeClose, isSwipeCloseLocked } from './swipeBehavior';

// Haptics
export {
  hapticLight,
  hapticMedium,
  hapticHeavy,
  hapticSuccess,
  hapticError,
  hapticSelection,
} from './haptics';

// Types (re-export for consumers)
export type {
  TelegramContext,
  TelegramUser,
  LaunchData,
  ThemeColors,
} from './types';
