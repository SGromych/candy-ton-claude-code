// Main application bootstrap sequence.
// Order: Telegram → Auth → Phaser.
// Errors are surfaced to the #error div so the user sees feedback instead of
// a blank screen.

import { initTelegram, expandViewport } from '../../telegram';
import { authenticate, setDevModeAuth } from '../../services/api/authService';
import { gameConfig } from '../../game/config/gameConfig';
import { env } from '../config/env';
import Phaser from 'phaser';
import { initTelemetry, track } from '../../services/telemetry/telemetryClient';

function showError(message: string): void {
  const errorEl = document.getElementById('error');
  if (errorEl !== null) {
    errorEl.style.display = 'block';
    errorEl.textContent = `[90s Match] ${message}`;
  }
  console.error('[bootstrap]', message);
}

export async function bootstrap(): Promise<void> {
  try {
    // Step 1 — Telegram SDK (all modules init inside)
    const ctx = await initTelegram();
    expandViewport();

    // Step 2 — Telemetry (start collecting before auth)
    initTelemetry();
    track('app_opened');

    // Step 3 — Backend auth
    if (ctx.isMock) {
      setDevModeAuth();
    } else {
      await authenticate(ctx.initDataRaw, ctx.platform, env.appVersion);
      track('auth_success');
    }

    // Step 4 — Phaser
    new Phaser.Game(gameConfig);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Unknown bootstrap error';
    showError(message);
    throw err;
  }
}
