-- Migration: initial_schema
-- Created: 2026-03-10
-- Description: Full domain model for 90s Match MVP
--
-- Tables:
--   users              — player records (created on first Telegram auth)
--   auth_sessions      — JWT session records
--   game_sessions      — per-match records (seed, rules, result)
--   score_submissions  — submitted game results (one per game_session)
--   leaderboard_entries — materialized leaderboard rows
--   telemetry_events   — analytics event log

-- CreateTable
CREATE TABLE "users" (
    "id"               TEXT        NOT NULL,
    "telegram_user_id" TEXT        NOT NULL,
    "username"         TEXT,
    "first_name"       TEXT        NOT NULL,
    "last_name"        TEXT,
    "language_code"    TEXT,
    "avatar_url"       TEXT,
    "is_blocked"       BOOLEAN     NOT NULL DEFAULT false,
    "best_score"       INTEGER     NOT NULL DEFAULT 0,
    "total_games"      INTEGER     NOT NULL DEFAULT 0,
    "total_wins"       INTEGER     NOT NULL DEFAULT 0,
    "created_at"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"       TIMESTAMP(3) NOT NULL,
    "last_seen_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auth_sessions" (
    "id"          TEXT        NOT NULL,
    "user_id"     TEXT        NOT NULL,
    "token_id"    TEXT        NOT NULL,
    "issued_at"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at"  TIMESTAMP(3) NOT NULL,
    "revoked_at"  TIMESTAMP(3),
    "device_info" TEXT,
    "platform"    TEXT,
    "app_version" TEXT,

    CONSTRAINT "auth_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "game_sessions" (
    "id"                   TEXT        NOT NULL,
    "user_id"              TEXT        NOT NULL,
    "session_status"       TEXT        NOT NULL DEFAULT 'active',
    "seed"                 TEXT        NOT NULL,
    "board_config_version" TEXT        NOT NULL DEFAULT '1.0',
    "rules_version"        TEXT        NOT NULL DEFAULT '1.0',
    "started_at"           TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at"          TIMESTAMP(3),
    "expires_at"           TIMESTAMP(3) NOT NULL,
    "moves_limit"          INTEGER     NOT NULL,
    "target_score"         INTEGER     NOT NULL,
    "final_score"          INTEGER,
    "moves_used"           INTEGER,
    "win"                  BOOLEAN,
    "submit_status"        TEXT        NOT NULL DEFAULT 'pending',
    "verification_status"  TEXT        NOT NULL DEFAULT 'pending',

    CONSTRAINT "game_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "score_submissions" (
    "id"              TEXT        NOT NULL,
    "game_session_id" TEXT        NOT NULL,
    "user_id"         TEXT        NOT NULL,
    "score"           INTEGER     NOT NULL,
    "payload_json"    JSONB       NOT NULL,
    "received_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "accepted_at"     TIMESTAMP(3),
    "rejected_at"     TIMESTAMP(3),
    "reject_reason"   TEXT,

    CONSTRAINT "score_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leaderboard_entries" (
    "id"          TEXT        NOT NULL,
    "period_type" TEXT        NOT NULL,
    "period_key"  TEXT        NOT NULL,
    "user_id"     TEXT        NOT NULL,
    "best_score"  INTEGER     NOT NULL,
    "rank"        INTEGER     NOT NULL,
    "updated_at"  TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leaderboard_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "telemetry_events" (
    "id"              TEXT        NOT NULL,
    "user_id"         TEXT,
    "game_session_id" TEXT,
    "event_name"      TEXT        NOT NULL,
    "event_time"      TIMESTAMP(3) NOT NULL,
    "payload_json"    JSONB,
    "app_version"     TEXT,
    "platform"        TEXT,
    "build_type"      TEXT,
    "received_at"     TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "telemetry_events_pkey" PRIMARY KEY ("id")
);

-- ─────────────────────────────────────────────────────────────────────────────
-- Unique constraints
-- ─────────────────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX "users_telegram_user_id_key"
    ON "users"("telegram_user_id");

CREATE UNIQUE INDEX "auth_sessions_token_id_key"
    ON "auth_sessions"("token_id");

CREATE UNIQUE INDEX "score_submissions_game_session_id_key"
    ON "score_submissions"("game_session_id");

CREATE UNIQUE INDEX "leaderboard_entries_period_type_period_key_user_id_key"
    ON "leaderboard_entries"("period_type", "period_key", "user_id");

-- ─────────────────────────────────────────────────────────────────────────────
-- Indexes
-- ─────────────────────────────────────────────────────────────────────────────

-- users
CREATE INDEX "users_telegram_user_id_idx"
    ON "users"("telegram_user_id");

-- auth_sessions
CREATE INDEX "auth_sessions_user_id_idx"
    ON "auth_sessions"("user_id");

CREATE INDEX "auth_sessions_token_id_idx"
    ON "auth_sessions"("token_id");

-- game_sessions
CREATE INDEX "game_sessions_user_id_idx"
    ON "game_sessions"("user_id");

CREATE INDEX "game_sessions_user_id_started_at_idx"
    ON "game_sessions"("user_id", "started_at");

CREATE INDEX "game_sessions_session_status_idx"
    ON "game_sessions"("session_status");

-- score_submissions
CREATE INDEX "score_submissions_game_session_id_idx"
    ON "score_submissions"("game_session_id");

CREATE INDEX "score_submissions_user_id_idx"
    ON "score_submissions"("user_id");

-- leaderboard_entries
CREATE INDEX "leaderboard_entries_period_type_period_key_rank_idx"
    ON "leaderboard_entries"("period_type", "period_key", "rank");

-- telemetry_events
CREATE INDEX "telemetry_events_event_name_event_time_idx"
    ON "telemetry_events"("event_name", "event_time");

CREATE INDEX "telemetry_events_user_id_idx"
    ON "telemetry_events"("user_id");

CREATE INDEX "telemetry_events_game_session_id_idx"
    ON "telemetry_events"("game_session_id");

-- ─────────────────────────────────────────────────────────────────────────────
-- Foreign keys
-- ─────────────────────────────────────────────────────────────────────────────

ALTER TABLE "auth_sessions"
    ADD CONSTRAINT "auth_sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "game_sessions"
    ADD CONSTRAINT "game_sessions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "score_submissions"
    ADD CONSTRAINT "score_submissions_game_session_id_fkey"
    FOREIGN KEY ("game_session_id") REFERENCES "game_sessions"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "score_submissions"
    ADD CONSTRAINT "score_submissions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "leaderboard_entries"
    ADD CONSTRAINT "leaderboard_entries_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "telemetry_events"
    ADD CONSTRAINT "telemetry_events_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "users"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
