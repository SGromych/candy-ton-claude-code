import { z } from 'zod';

export const TelemetryEventSchema = z.object({
  eventName: z.string(),
  eventTime: z.string(),
  gameSessionId: z.string().optional(),
  payload: z.record(z.unknown()).optional(),
});

export type TelemetryEvent = z.infer<typeof TelemetryEventSchema>;

export const TelemetryBatchRequestSchema = z.object({
  events: z.array(TelemetryEventSchema).min(1),
});

export type TelemetryBatchRequest = z.infer<typeof TelemetryBatchRequestSchema>;

export interface TelemetryBatchResponse {
  accepted: number;
}

// Known event names (non-exhaustive — allows extension)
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
