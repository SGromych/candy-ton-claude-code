# apps/api — 90s Match Backend API

Backend service for 90s Match Telegram Mini App.

**Stack:** Fastify · TypeScript · Prisma · PostgreSQL · Redis · BullMQ · JWT

---

## Directory Structure

```
apps/api/
├── prisma/
│   └── schema.prisma          — Prisma data model (all entities)
├── src/
│   ├── main.ts                — Entry point
│   ├── app.ts                 — Fastify app factory (plugin + route registration)
│   ├── config/
│   │   └── env.ts             — Typed environment config
│   ├── types/
│   │   └── fastify.d.ts       — FastifyInstance type augmentation (prisma, redis, authenticate)
│   ├── plugins/
│   │   ├── prisma.plugin.ts   — Prisma client decoration
│   │   ├── redis.plugin.ts    — Redis client decoration
│   │   ├── jwt.plugin.ts      — JWT auth + authenticate guard
│   │   ├── cors.plugin.ts     — CORS headers
│   │   ├── helmet.plugin.ts   — Security headers
│   │   ├── swagger.plugin.ts  — OpenAPI docs (/docs)
│   │   └── error-handler.plugin.ts — Global error + 404 handling
│   ├── modules/
│   │   ├── health/            — GET /health/live · /health/ready
│   │   ├── auth/              — POST /v1/auth/telegram
│   │   ├── users/             — GET /v1/me · /v1/me/stats
│   │   ├── game-sessions/     — POST /v1/game-sessions · /:id/finish · GET /:id
│   │   ├── leaderboards/      — GET /v1/leaderboard/global · /weekly · /friends
│   │   └── telemetry/         — POST /v1/telemetry/batch
│   ├── domain/
│   │   ├── entities/          — Domain entity types (Phase 3+)
│   │   └── services/          — Domain services (Phase 4+)
│   ├── lib/
│   │   └── telegram/          — init data validation helpers (Phase 4)
│   └── jobs/                  — BullMQ background workers (Phase 18)
```

---

## Getting Started

### 1. Prerequisites

- Node.js >= 20
- pnpm >= 9
- PostgreSQL 16
- Redis 7

The fastest way to get PostgreSQL and Redis locally is Docker:

```bash
docker-compose up postgres redis -d
```

### 2. Environment

```bash
cp .env.example .env
```

Edit `.env` as needed. Key variables:

| Variable | Description | Default |
|---|---|---|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/90smatch` |
| `REDIS_URL` | Redis connection string | `redis://localhost:6379` |
| `JWT_SECRET` | JWT signing secret — **change in production** | `change-me-in-production-...` |
| `JWT_EXPIRES_IN` | JWT token lifetime | `1h` |
| `TG_BOT_TOKEN` | Telegram bot token (for init data validation) | — |
| `CORS_ORIGIN` | Allowed CORS origin | `http://localhost:3000` |

### 3. Generate Prisma client

```bash
pnpm --filter api db:generate
```

### 4. Run database migrations

```bash
pnpm --filter api db:migrate
```

This runs `prisma migrate dev` which creates the database and applies migrations.

### 5. Start development server

```bash
pnpm --filter api dev
```

The API starts on `http://localhost:4000`.

**Available immediately:**

- `GET http://localhost:4000/health/live` — liveness
- `GET http://localhost:4000/health/ready` — readiness (checks DB + Redis)
- `GET http://localhost:4000/docs` — Swagger UI (OpenAPI)

---

## API Endpoints

All endpoints are versioned under `/v1`. Protected endpoints require a `Bearer` JWT token.

| Method | Path | Auth | Status |
|---|---|---|---|
| `GET` | `/health/live` | No | ✅ Ready |
| `GET` | `/health/ready` | No | ✅ Ready |
| `POST` | `/v1/auth/telegram` | No | ✅ Ready |
| `GET` | `/v1/me` | Yes | 🔧 Phase 5 |
| `GET` | `/v1/me/stats` | Yes | 🔧 Phase 5 |
| `POST` | `/v1/game-sessions` | Yes | 🔧 Phase 12 |
| `POST` | `/v1/game-sessions/:id/finish` | Yes | 🔧 Phase 12 |
| `GET` | `/v1/game-sessions/:id` | Yes | 🔧 Phase 12 |
| `GET` | `/v1/leaderboard/global` | Yes | 🔧 Phase 14 |
| `GET` | `/v1/leaderboard/weekly` | Yes | 🔧 Phase 14 |
| `GET` | `/v1/leaderboard/friends` | Yes | Stub (returns empty) |
| `POST` | `/v1/telemetry/batch` | No | ✅ Accepts (logs only) |

### Swagger / OpenAPI

In development mode, Swagger UI is available at:

```
http://localhost:4000/docs
```

---

## Auth Flow

### Endpoint

```
POST /v1/auth/telegram
```

No authentication required. This is the entry point for all Telegram Mini App users.

### Request body

```json
{
  "initDataRaw": "<window.Telegram.WebApp.initData string forwarded verbatim>",
  "platform": "ios",
  "appVersion": "1.0.0"
}
```

| Field | Type | Description |
|---|---|---|
| `initDataRaw` | `string` | Raw `initData` string from `window.Telegram.WebApp.initData`. Never parsed on the frontend. |
| `platform` | `"ios" \| "android" \| "tdesktop" \| "web" \| "unknown"` | Client platform. |
| `appVersion` | `string` | Client app version string. |

### Response (200)

```json
{
  "accessToken": "<JWT>",
  "expiresIn": 604800,
  "user": {
    "id": "<uuid>",
    "telegramUserId": "123456789",
    "username": "alice90s",
    "firstName": "Alice",
    "lastName": "Smith",
    "avatarUrl": "https://cdn.example.com/alice.jpg",
    "isPremium": true,
    "bestScore": 500,
    "totalGames": 10,
    "createdAt": "2026-01-01T00:00:00.000Z"
  },
  "featureFlags": {
    "soundEnabled": true,
    "hapticsEnabled": true,
    "leaderboardEnabled": true
  }
}
```

`expiresIn` is in seconds (7 days = 604800).

### Error responses (401)

| `error` code | Cause |
|---|---|
| `SIGNATURE_MISSING` | initData has no hash field |
| `SIGNATURE_INVALID` | HMAC check failed — possible tampering |
| `AUTH_DATE_INVALID` | `auth_date` field missing or malformed |
| `EXPIRED` | initData is older than 24 hours |
| `USER_MISSING` | initData does not contain a user object |
| `UNKNOWN` | Unexpected validation error |

Error body:
```json
{ "error": "SIGNATURE_INVALID", "message": "..." }
```

### Using the token in subsequent requests

Include the token in the `Authorization` header for all protected endpoints:

```
Authorization: Bearer <accessToken>
```

The JWT plugin verifies the token and populates `request.userId` (the internal DB user id) and
`request.jwtPayload` (`{ sub, sessionId, jti }`) on every authenticated request.

### Security notes

- **initData validation happens server-side only.** The frontend must never validate or trust the
  Telegram identity itself — it only forwards `initData` to the backend.
- `botToken` is read exclusively from server environment config (`TG_BOT_TOKEN`). It is never
  exposed to the client.
- The HMAC signature check uses `@tma.js/init-data-node` with a 24-hour expiry window.
- Each successful auth creates a new `AuthSession` row in the database, enabling future
  token revocation via `revokedAt`.

### Flow diagram

```
Client                          Server
  │                               │
  │  POST /v1/auth/telegram       │
  │  { initDataRaw, platform,     │
  │    appVersion }               │
  │ ─────────────────────────────►│
  │                               │  1. validate HMAC signature (botToken server-side only)
  │                               │  2. parse user fields from initData
  │                               │  3. upsert User in DB (create or update profile fields)
  │                               │  4. create AuthSession (tokenId = random UUID)
  │                               │  5. sign JWT { sub: user.id, sessionId, jti: tokenId }
  │  { accessToken, expiresIn,    │
  │    user, featureFlags }       │
  │ ◄─────────────────────────────│
  │                               │
  │  GET /v1/me                   │
  │  Authorization: Bearer <JWT>  │
  │ ─────────────────────────────►│
  │                               │  jwtVerify() → request.userId = payload.sub
```

---

## Plugin Architecture

Plugins are registered with `fastify-plugin` (fp) which breaks scope isolation so decorations are visible across the entire app:

| Plugin | Decoration | Description |
|---|---|---|
| `prisma.plugin` | `fastify.prisma` | PrismaClient with auto-connect/disconnect |
| `redis.plugin` | `fastify.redis` | ioredis instance |
| `jwt.plugin` | `fastify.authenticate` | JWT verify hook for protected routes |
| `cors.plugin` | — | CORS headers |
| `helmet.plugin` | — | Secure HTTP headers |
| `swagger.plugin` | — | OpenAPI spec + Swagger UI at `/docs` |
| `error-handler.plugin` | — | Global error + 404 handling |

---

## Database Setup

### Schema overview

Schema lives in `prisma/schema.prisma`. All tables use snake_case column names mapped from camelCase Prisma fields.

### Entity map

```
users
 ├── auth_sessions          (1:N — one user, many app sessions)
 ├── game_sessions          (1:N — one user, many games)
 │    └── score_submissions (1:1 — one game, one submitted result)
 ├── leaderboard_entries    (1:N — one user, entries per period)
 └── telemetry_events       (1:N — nullable, anonymous events allowed)
```

### Tables

| Table | PK | Key fields | Notes |
|---|---|---|---|
| `users` | `id` (UUID) | `telegram_user_id` UNIQUE | Created on first Telegram auth |
| `auth_sessions` | `id` | `token_id` UNIQUE, `user_id` FK | JWT session record; `revoked_at` for logout |
| `game_sessions` | `id` | `user_id` FK, `seed`, `session_status` | Owns seed + rules config; `expires_at` for TTL |
| `score_submissions` | `id` | `game_session_id` UNIQUE FK | One per game; `payload_json` stores move trace |
| `leaderboard_entries` | `id` | UNIQUE(`period_type`, `period_key`, `user_id`) | Materialized; updated by background job |
| `telemetry_events` | `id` | `event_name`, `event_time` | `user_id` nullable — accepts pre-auth events |

### Indexes

| Table | Index | Purpose |
|---|---|---|
| `users` | `telegram_user_id` | Fast lookup on auth |
| `auth_sessions` | `user_id`, `token_id` | Session queries |
| `game_sessions` | `user_id`, `(user_id, started_at)`, `session_status` | History + active session queries |
| `score_submissions` | `game_session_id`, `user_id` | Lookup by session or player |
| `leaderboard_entries` | `(period_type, period_key, rank)` | Ordered leaderboard fetch |
| `telemetry_events` | `(event_name, event_time)`, `user_id`, `game_session_id` | Analytics queries |

### Status enums (stored as TEXT)

**`game_sessions.session_status`:** `active` · `finished` · `expired` · `abandoned`

**`game_sessions.submit_status`:** `pending` · `submitted` · `accepted` · `rejected`

**`game_sessions.verification_status`:** `pending` · `accepted` · `rejected` · `skipped`

**`leaderboard_entries.period_type`:** `global` · `weekly` · `friends`

**`leaderboard_entries.period_key`:**
- `global` → `'all'`
- `weekly` → ISO week string, e.g. `'2026-W10'`

### Migrations

Migrations live in `prisma/migrations/`. The first migration creates all tables, indexes and foreign keys.

```
prisma/migrations/
├── migration_lock.toml                          — provider lock file
└── 20260310000000_initial_schema/
    └── migration.sql                            — full DDL
```

#### Apply migrations (dev)

```bash
# Start database first
docker-compose up postgres -d

# Apply all pending migrations
pnpm --filter api db:migrate
```

`prisma migrate dev` applies migrations AND re-generates the Prisma client automatically.

#### Apply migrations (production / CI)

```bash
pnpm --filter api db:migrate:deploy
```

`prisma migrate deploy` applies pending migrations without prompting. Safe for CI/CD.

#### Reset dev database

```bash
pnpm --filter api exec prisma migrate reset
```

Drops the database, re-creates it, applies all migrations, then runs the seed.

### Seed

`prisma/seed.ts` populates development data:

- One dev test user (`telegram_user_id = '000000001'`)
- Five placeholder leaderboard users with scores

```bash
pnpm --filter api db:seed
```

Seed is skipped automatically when `NODE_ENV=production`.

### Prisma Studio

```bash
pnpm --filter api exec prisma studio
```

Opens a browser-based DB explorer at `http://localhost:5555`.

### Useful commands

```bash
# Generate Prisma client after schema changes
pnpm --filter api db:generate

# Create a new migration after schema change
cd apps/api && npx prisma migrate dev --name <description>

# Check migration status
cd apps/api && npx prisma migrate status

# Open Prisma Studio
pnpm --filter api exec prisma studio
```

---

## Scripts

```bash
pnpm --filter api dev              # Start dev server with hot reload
pnpm --filter api build            # Compile TypeScript
pnpm --filter api start            # Run compiled build
pnpm --filter api typecheck        # TypeScript check (no emit)
pnpm --filter api test             # Run tests
pnpm --filter api db:generate      # Generate Prisma client
pnpm --filter api db:migrate       # Run migrations (dev)
pnpm --filter api db:migrate:deploy # Run migrations (production)
pnpm --filter api db:seed          # Seed database
```
