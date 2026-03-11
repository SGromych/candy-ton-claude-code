// Swipe / closing behavior — prevent accidental swipe-to-close during gameplay.
// Uses @tma.js/sdk ClosingBehavior component.

import {
  initClosingBehavior,
  type ClosingBehavior,
} from '@tma.js/sdk';

let _closingBehavior: ClosingBehavior | null = null;

export function initSwipeBehaviorModule(isMock: boolean): void {
  if (isMock) return;
  const [closingBehavior] = initClosingBehavior();
  _closingBehavior = closingBehavior;
}

/**
 * Lock swipe-to-close — shows a confirmation dialog before closing.
 * Call this when entering gameplay to prevent accidental dismissal.
 */
export function lockSwipeClose(): void {
  _closingBehavior?.enableConfirmation();
}

/**
 * Unlock swipe-to-close — allows the Mini App to close normally.
 * Call this when leaving gameplay (result screen, main menu).
 */
export function unlockSwipeClose(): void {
  _closingBehavior?.disableConfirmation();
}

/** Returns true if swipe-close is currently locked. */
export function isSwipeCloseLocked(): boolean {
  return _closingBehavior?.isConfirmationNeeded ?? false;
}
