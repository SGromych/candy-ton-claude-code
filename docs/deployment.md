# Deployment — 90s Match

## Environments

| Env | Description |
|---|---|
| `local` | Developer machine, HTTP allowed |
| `dev` | Shared dev server |
| `stage` | Staging, HTTPS required |
| `prod` | Production, HTTPS required |

## Local Setup

```bash
docker-compose up postgres redis -d
pnpm install
pnpm --filter api db:migrate
pnpm dev:api
pnpm dev:web
```

## Production

- `apps/web` — static build deployed to CDN / nginx
- `apps/api` — Docker container
- `apps/bot` — Docker container
- PostgreSQL + Redis — managed services or self-hosted

HTTPS is required for Telegram Mini Apps in production.
