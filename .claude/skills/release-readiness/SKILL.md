# Skill: release-readiness

Check if the project is ready for dev/stage deployment.

## Checklist

### Infrastructure
- [ ] `docker-compose.yml` exists and includes postgres, redis, api, bot
- [ ] `.env.example` present for web, api, bot
- [ ] `infra/nginx/` config present
- [ ] Prisma migrations up to date (`prisma migrate status`)

### Backend
- [ ] `GET /health/live` and `GET /health/ready` return 200
- [ ] `POST /v1/auth/telegram` validates init data
- [ ] `POST /v1/game-sessions` and `POST /v1/game-sessions/:id/finish` work
- [ ] Leaderboard endpoints respond
- [ ] Telemetry batch endpoint responds

### Frontend
- [ ] Vite build succeeds (`pnpm --filter web build`)
- [ ] Phaser initializes in Telegram Mini App environment
- [ ] Auth bootstrap completes before game start
- [ ] Game session created and finished via API
- [ ] Haptics and viewport work on mobile

### Game Core
- [ ] All unit tests pass (`pnpm --filter game-core test`)
- [ ] No Phaser/Telegram imports in game-core

### Bot
- [ ] /start opens Mini App
- [ ] /play sends launch button
- [ ] /leaderboard returns top list

### Security
- [ ] No secrets in source files
- [ ] Bot token not exposed to frontend
- [ ] JWT_SECRET is non-trivial
- [ ] Telegram init data validated server-side only

## Output
Pass/fail per item. Blockers listed separately.
