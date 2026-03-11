// Haptic feedback — tactile responses for game interactions.

import { initHapticFeedback, type HapticFeedback } from '@tma.js/sdk';

let _haptic: HapticFeedback | null = null;

export function initHapticsModule(isMock: boolean): void {
  if (isMock) return;
  _haptic = initHapticFeedback();
}

/** Light impact — tile swap, UI tap. */
export function hapticLight(): void {
  _haptic?.impactOccurred('light');
}

/** Medium impact — match found. */
export function hapticMedium(): void {
  _haptic?.impactOccurred('medium');
}

/** Heavy impact — cascade combo. */
export function hapticHeavy(): void {
  _haptic?.impactOccurred('heavy');
}

/** Success notification — game won. */
export function hapticSuccess(): void {
  _haptic?.notificationOccurred('success');
}

/** Error notification — invalid move or game over. */
export function hapticError(): void {
  _haptic?.notificationOccurred('error');
}

/** Selection changed — tile hover/drag. */
export function hapticSelection(): void {
  _haptic?.selectionChanged();
}
