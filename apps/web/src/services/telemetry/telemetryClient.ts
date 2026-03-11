// Batched telemetry client.
// Collects events in memory and flushes them periodically or on page unload.
// Never blocks gameplay — all sends are fire-and-forget.

import { env } from '../../app/config/env';
import { gameStore } from '../../store/gameStore';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type TelemetryEventName =
  | 'app_opened'
  | 'auth_success'
  | 'game_started'
  | 'move_valid'
  | 'move_invalid'
  | 'cascade_started'
  | 'reshuffle_triggered'
  | 'game_won'
  | 'game_lost'
  | 'leaderboard_opened'
  | 'restart_clicked';

interface QueuedEvent {
  eventName: string;
  eventTime: string;
  gameSessionId?: string;
  payload?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const FLUSH_INTERVAL_MS = 5_000;
const MAX_QUEUE_SIZE = 100;

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

let queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setInterval> | null = null;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Track a telemetry event. Events are queued and sent in batches.
 */
export function track(
  eventName: TelemetryEventName,
  payload?: Record<string, unknown>,
): void {
  const event: QueuedEvent = {
    eventName,
    eventTime: new Date().toISOString(),
  };

  if (gameStore.sessionId) {
    event.gameSessionId = gameStore.sessionId;
  }

  if (payload) {
    event.payload = payload;
  }

  queue.push(event);

  // Flush immediately if queue is full
  if (queue.length >= MAX_QUEUE_SIZE) {
    flush();
  }
}

/**
 * Initialize the telemetry pipeline.
 * Starts the periodic flush timer and registers page-unload handlers.
 */
export function initTelemetry(): void {
  // Periodic flush
  if (flushTimer === null) {
    flushTimer = setInterval(flush, FLUSH_INTERVAL_MS);
  }

  // Flush on page hide (tab switch, app minimize, navigation away)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flush();
    }
  });

  // Last-resort flush on beforeunload
  window.addEventListener('beforeunload', () => {
    flush();
  });
}

/**
 * Send all queued events to the backend. Non-blocking, never throws.
 */
export function flush(): void {
  if (queue.length === 0) {
    return;
  }

  // Grab current queue and reset
  const batch = queue;
  queue = [];

  // Build headers
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (gameStore.token) {
    headers['Authorization'] = `Bearer ${gameStore.token}`;
  }

  // Use sendBeacon for page-unload scenarios, fetch otherwise
  const body = JSON.stringify({ events: batch });
  const url = `${env.apiBaseUrl}/v1/telemetry/batch`;

  if (document.visibilityState === 'hidden' && navigator.sendBeacon) {
    // sendBeacon is guaranteed to be sent even during page unload
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon(url, blob);
  } else {
    // Normal fetch — fire and forget
    fetch(url, { method: 'POST', headers, body }).catch(() => {
      // Silently discard — telemetry should never break the app
    });
  }
}
