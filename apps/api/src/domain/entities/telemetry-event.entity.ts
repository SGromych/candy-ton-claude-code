import type { TelemetryEvent as PrismaTelemetryEvent } from '@prisma/client';

export type TelemetryEvent = PrismaTelemetryEvent;

/**
 * Known analytics event names.
 * The list is non-exhaustive — new events can be added without a schema change.
 */
export type KnownEventName =
  | 'app_opened'
  | 'auth_success'
  | 'auth_failed'
  | 'main_menu_opened'
  | 'game_started'
  | 'move_valid'
  | 'move_invalid'
  | 'cascade_started'
  | 'cascade_finished'
  | 'reshuffle_triggered'
  | 'game_won'
  | 'game_lost'
  | 'score_submitted'
  | 'score_rejected'
  | 'leaderboard_opened'
  | 'restart_clicked';

export interface CreateTelemetryEventInput {
  userId: string | null;
  gameSessionId: string | null;
  eventName: string;
  eventTime: Date;
  payloadJson: Record<string, unknown> | null;
  appVersion: string | null;
  platform: string | null;
  buildType: string | null;
}
