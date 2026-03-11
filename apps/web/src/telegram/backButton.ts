// Back Button — show/hide and handle clicks.
// initBackButton returns [BackButton, CleanupFn].

import { initBackButton as sdkInitBackButton, type BackButton } from '@tma.js/sdk';

let _backButton: BackButton | null = null;

export function initBackButtonModule(isMock: boolean): void {
  if (isMock) return;
  const [backButton] = sdkInitBackButton();
  _backButton = backButton;
}

/** Show the back button and register a click handler. */
export function showBackButton(onClick: () => void): void {
  if (_backButton === null) return;
  _backButton.show();
  _backButton.on('click', onClick);
}

/** Hide the back button and remove all click handlers. */
export function hideBackButton(): void {
  if (_backButton === null) return;
  _backButton.hide();
}
