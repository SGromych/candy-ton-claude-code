# 90s Match

> Telegram Mini App match-3 game built with TypeScript, Phaser 3, Fastify, and grammY.

## Repository Structure

```
90s-match/
├── apps/
│   ├── web/              — Telegram Mini App client (Vite + Phaser 3)
│   ├── api/              — Backend API (Fastify + Prisma + PostgreSQL + Redis)
│   └── bot/              — Telegram Bot (grammY)
├── packages/
│   ├── game-core/        — Deterministic match-3 rules engine
│   ├── shared/           — Common types and utilities
│   ├── ui-contracts/     — API DTOs and Zod schemas
│   ├── eslint-config/    — Shared ESLint config
│   └── tsconfig/         — Shared TypeScript configs
├── infra/docker/         — Dockerfiles for api and bot
├── docs/                 — Architecture and API docs
└── docker-compose.yml    — Local dev infrastructure
```

## Architecture

| Layer | Location | Responsibility |
|---|---|---|
| Game Core | `packages/game-core` | Pure rules: board, moves, matches, cascades, scoring |
| Presentation | `apps/web/src/game` | Phaser scenes, rendering, animations, HUD |
| Telegram Adapter | `apps/web/src/telegram` | SDK init, viewport, haptics, back button |
| Backend | `apps/api` | Auth, sessions, leaderboard, telemetry, background jobs |
| Bot | `apps/bot` | Telegram entry point, Mini App launch button |

Strict boundaries: game-core has zero external deps; Telegram SDK only in `apps/web/src/telegram`; DB access only in `apps/api`.

---

## Prerequisites

- **Node.js** >= 20
- **pnpm** >= 9
- **Docker** + **Docker Compose** (for PostgreSQL and Redis)

---

## Quick Start

### 1. Clone and install

```bash
git clone <repo-url> 90s-match
cd 90s-match
pnpm install
```

If prompted about build scripts, run `pnpm approve-builds` and select all.

### 2. Start infrastructure (PostgreSQL + Redis)

```bash
pnpm infra:up
```

This runs `docker compose up postgres redis -d`. Postgres on `:5432`, Redis on `:6379`.

### 3. Configure environment variables

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
cp apps/bot/.env.example apps/bot/.env
```

Edit `apps/api/.env`:
- Set `TG_BOT_TOKEN` — get it from [@BotFather](https://t.me/BotFather)
- Set `JWT_SECRET` — any long random string

Edit `apps/bot/.env`:
- Set `BOT_TOKEN` — same token as `TG_BOT_TOKEN`

### 4. Set up database

```bash
pnpm db:setup
```

This runs migrations, generates Prisma client, and seeds the database. Equivalent to:

```bash
pnpm db:migrate        # apply Prisma migrations
pnpm db:generate       # generate Prisma client
pnpm db:seed           # seed with sample data
```

### 5. Start development servers

Run each in a separate terminal:

```bash
# Terminal 1 — API (http://localhost:4000)
pnpm dev:api

# Terminal 2 — Web client (http://localhost:3000)
pnpm dev:web

# Terminal 3 — Telegram bot
pnpm dev:bot
```

Or run all at once (logs will be interleaved):

```bash
pnpm dev:api & pnpm dev:web & pnpm dev:bot
```

### 6. Verify

- API health: http://localhost:4000/health/live
- Swagger UI: http://localhost:4000/docs
- Web client: http://localhost:3000
- Bot: send `/start` to your bot in Telegram

---

## Web Client (Vite Dev Server)

The web client runs outside Docker via Vite for instant HMR:

```bash
pnpm dev:web
```

It connects to the local API at `http://localhost:4000` (configured via `VITE_API_BASE_URL`).

For testing inside Telegram, you need HTTPS. Use a tunnel:

```bash
npx ngrok http 3000
```

Then set the tunnel URL as `MINI_APP_URL` in `apps/bot/.env` and configure it in BotFather.

---

## Available Scripts

### Root

| Script | Description |
|---|---|
| `pnpm dev:api` | Start API dev server (port 4000) |
| `pnpm dev:web` | Start web dev server (port 3000) |
| `pnpm dev:bot` | Start Telegram bot |
| `pnpm infra:up` | Start PostgreSQL + Redis containers |
| `pnpm infra:down` | Stop all containers |
| `pnpm infra:reset` | Destroy volumes and restart infra |
| `pnpm db:setup` | Migrate + generate + seed |
| `pnpm db:migrate` | Run Prisma migrations |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:seed` | Seed database |
| `pnpm typecheck` | Type-check all packages |
| `pnpm lint` | Lint all packages |
| `pnpm test` | Run all tests |
| `pnpm build` | Build all packages |
| `pnpm docker:full` | Build and run everything in Docker |

### Per-app

| App | Script | Description |
|---|---|---|
| api | `pnpm --filter api dev` | Dev server with watch |
| api | `pnpm --filter api test` | Run API tests |
| api | `pnpm --filter api db:migrate` | Run migrations |
| web | `pnpm --filter web dev` | Vite dev server |
| web | `pnpm --filter web build` | Production build |
| bot | `pnpm --filter bot dev` | Bot with watch |

---

## Docker Compose

### Development (recommended)

Run only infrastructure in Docker, apps natively:

```bash
pnpm infra:up          # postgres + redis
pnpm dev:api           # API natively with hot reload
pnpm dev:web           # Vite HMR
pnpm dev:bot           # bot with watch
```

### Full stack in Docker

Build and run everything:

```bash
pnpm docker:full
```

This starts postgres, redis, api, and bot in containers. Web client still runs via Vite locally.

### Reset everything

```bash
pnpm infra:reset
pnpm db:setup
```

---

## Environment Variables

### `apps/api/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | no | `4000` | API server port |
| `NODE_ENV` | no | `development` | Environment |
| `DATABASE_URL` | no | `postgresql://...localhost:5432/90smatch` | PostgreSQL connection |
| `REDIS_URL` | no | `redis://localhost:6379` | Redis connection |
| `JWT_SECRET` | yes | `dev-secret...` | JWT signing key |
| `JWT_EXPIRES_IN` | no | `7d` | Token TTL |
| `TG_BOT_TOKEN` | yes | — | Telegram bot token from BotFather |
| `CORS_ORIGIN` | no | `*` | Allowed CORS origin |

### `apps/web/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_BASE_URL` | no | `http://localhost:4000` | API URL |
| `VITE_APP_VERSION` | no | `0.1.0` | App version |
| `VITE_TELEGRAM_DEBUG` | no | `true` | Mock Telegram env locally |

### `apps/bot/.env`

| Variable | Required | Default | Description |
|---|---|---|---|
| `BOT_TOKEN` | yes | — | Telegram bot token |
| `API_BASE_URL` | no | `http://localhost:4000` | API URL |
| `MINI_APP_URL` | yes | — | Deployed Mini App URL (HTTPS) |

---

## API Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/v1/auth/telegram` | no | Authenticate via Telegram init data |
| `GET` | `/v1/me` | yes | Player profile |
| `GET` | `/v1/me/stats` | yes | Player statistics |
| `POST` | `/v1/game-sessions` | yes | Start game session |
| `POST` | `/v1/game-sessions/:id/finish` | yes | Submit game result |
| `GET` | `/v1/leaderboard/global` | yes | Global leaderboard |
| `GET` | `/v1/leaderboard/weekly` | yes | Weekly leaderboard |
| `POST` | `/v1/telemetry/batch` | optional | Submit telemetry events |
| `GET` | `/health/live` | no | Liveness check |
| `GET` | `/health/ready` | no | Readiness check |

Idempotency: POST requests support `Idempotency-Key` header.

---

## Background Jobs (BullMQ)

| Job | Schedule | Purpose |
|---|---|---|
| `verify-score` | On each game finish | Async anti-cheat checks |
| `cleanup-expired-sessions` | Every 5 min | Mark expired sessions |
| `aggregate-leaderboard` | Every 2 min | Rebuild Redis leaderboard cache |

Jobs run in-process with the API server. Redis is the broker.

---

## Game Rules

- Board: **8x8**, **6** tile types
- Moves: **20** per game
- Target: **3000** points to win
- Mechanics: swap, match 3+, cascade, reshuffle

---

## Troubleshooting

**`pnpm install` fails with build script warning**
```bash
pnpm approve-builds    # select all with 'a'
```

**Database connection refused**
```bash
pnpm infra:up          # ensure postgres is running
docker compose ps      # check container status
```

**Prisma client not generated**
```bash
pnpm db:generate
```

**Bot doesn't respond to /start**
- Check `BOT_TOKEN` in `apps/bot/.env` matches BotFather
- Ensure no other bot instance is running (polling conflict)
- Check console for errors

**Port already in use**
```bash
# Find and kill process on port 4000
lsof -i :4000
kill <pid>
```

---

## Docs

- [Architecture](docs/architecture.md) — layer boundaries, data flows, Redis usage
- [API](docs/api.md) — endpoint reference
- [Gameplay](docs/gameplay.md) — game rules specification
- [Deployment](docs/deployment.md) — deployment guide

---

## License

Private project.
