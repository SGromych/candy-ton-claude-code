# Architecture — 90s Match

## Layer Map

```
Telegram App
     │
     ▼
apps/web (Vite + Phaser)
  ├── src/telegram/        ← Telegram SDK adapter (isolated)
  ├── src/game/scenes/     ← Phaser rendering only
  ├── src/game/systems/    ← Input, Animation, HUD systems
  ├── src/services/        ← API client, Auth client
  └── src/store/           ← Player session, game state
     │
     ├── imports ──────────────────────────────────┐
     ▼                                             ▼
packages/game-core                       packages/ui-contracts
  Pure rules engine                      DTO types + Zod schemas
  Board, Tiles, Matches                  (shared by web + api)
  Cascades, Scoring
  Zero external deps

     │ (future: server verification)
     ▼
apps/api (Fastify + Prisma)
  ├── src/modules/auth/
  ├── src/modules/users/
  ├── src/modules/game-sessions/
  ├── src/modules/leaderboards/
  ├── src/modules/telemetry/
  ├── src/plugins/          ← Prisma, Redis, JWT, Swagger, BullMQ, Idempotency
  ├── src/jobs/             ← BullMQ workers (verify-score, cleanup, aggregate)
  └── src/lib/telegram/     ← init data validation

     │
     ▼
apps/bot (grammY)
  Entry point only — no game logic
  /start /play /leaderboard /help
```

## Key Invariants

1. `packages/game-core` must never import from `phaser`, `@tma.js/*`, `fastify`, or `prisma`
2. `apps/web/src/telegram` is the only place where `@tma.js/sdk` is used
3. `apps/api` is the only place where `@prisma/client` is used
4. Game rules exist only in `packages/game-core` — never duplicated in Phaser scenes
5. Backend generates the seed; client must not generate authoritative scores

## Background Jobs (BullMQ)

All jobs use Redis as the broker (shared with app cache). Workers run in-process with the API server.

| Job | Queue | Schedule | Purpose |
|-----|-------|----------|---------|
| `verify-score` | verify-score | On demand (after finish) | Async anti-cheat checks on score submissions |
| `cleanup-expired-sessions` | cleanup-expired-sessions | Every 5 min | Marks expired active sessions |
| `aggregate-leaderboard` | aggregate-leaderboard | Every 2 min | Rebuilds Redis sorted sets from DB |

### verify-score
- Enqueued when a game session finishes (`finishSession`)
- Idempotent: job ID = `verify:{sessionId}`, checks `verificationStatus !== 'pending'`
- Current checks: theoretical max score, duration bounds, moveTrace consistency
- Extension point for replay verification and statistical anomaly detection

### cleanup-expired-sessions
- Batch-marks `active` sessions past `expiresAt` as `expired`
- Single-concurrency to avoid contention

### aggregate-leaderboard
- Rebuilds Redis sorted sets (`lb:zset:global:all`, `lb:zset:weekly:2026-W10`)
- Top 200 users per period, 10-minute TTL on sorted set keys
- Inline ZADD also happens on each score submission for real-time rank

## Redis Usage

| Purpose | Key pattern | TTL |
|---------|------------|-----|
| Leaderboard page cache | `lb:{period}:{key}:{limit}:{offset}` | 30s |
| Leaderboard sorted set | `lb:zset:{period}:{key}` | 600s |
| Idempotency | `idem:{client-key}` | 24h |
| BullMQ queues | `bull:*` | managed by BullMQ |

## Idempotency

POST/PUT/PATCH requests can include an `Idempotency-Key` header. The server caches the response in Redis (24h TTL) and returns it on duplicate requests. Applied globally via Fastify plugin.
