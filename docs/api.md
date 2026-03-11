# API Reference — 90s Match

Base URL: `/v1`

See `packages/ui-contracts/src/` for full DTO types and Zod schemas.

## Auth

### POST /v1/auth/telegram

Authenticate player via Telegram Mini App init data.

**Request:** `AuthTelegramRequest`
**Response:** `AuthTelegramResponse`

## Player

### GET /v1/me
### GET /v1/me/stats

## Game Sessions

### POST /v1/game-sessions
### POST /v1/game-sessions/:id/finish
### GET /v1/game-sessions/:id

## Leaderboard

### GET /v1/leaderboard/global
### GET /v1/leaderboard/weekly
### GET /v1/leaderboard/friends _(stub)_

## Telemetry

### POST /v1/telemetry/batch

## Health

### GET /health/live
### GET /health/ready
