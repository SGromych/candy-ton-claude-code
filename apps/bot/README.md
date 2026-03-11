# 90s Match — Telegram Bot

Telegram bot for the 90s Match Mini App. Provides commands to launch the game and view leaderboard.

## Commands

| Command        | Description                    |
| -------------- | ------------------------------ |
| `/start`       | Welcome message + play button  |
| `/play`        | Launch the Mini App            |
| `/leaderboard` | Show top 10 global players     |
| `/help`        | List available commands         |

## Setup

1. Copy `.env.example` to `.env` and fill in the values:

```
BOT_TOKEN=<your-bot-token>
API_BASE_URL=http://localhost:4000
MINI_APP_URL=https://t.me/<your_bot>/app
```

2. Install dependencies (from repo root):

```bash
pnpm install
```

3. Run in development mode:

```bash
pnpm --filter bot dev
```

4. Build and run in production:

```bash
pnpm --filter bot build
pnpm --filter bot start
```

## Architecture

- Uses **grammY** framework
- `/leaderboard` fetches data from the backend API (`GET /v1/leaderboard/global`)
- `/play` and `/start` use Telegram's `web_app` inline keyboard to open the Mini App
- No game logic in the bot — all gameplay happens in the Mini App
