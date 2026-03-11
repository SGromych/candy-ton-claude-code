#!/usr/bin/env bash
# Dev launcher — starts all services + cloudflare tunnel.
# Usage: bash scripts/dev.sh
#
# Stops everything on Ctrl+C.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

LOG_DIR="/tmp/90smatch-dev"
mkdir -p "$LOG_DIR"

cleanup() {
  echo ""
  echo "[dev] Shutting down..."
  kill $PID_TUNNEL $PID_API $PID_WEB $PID_BOT 2>/dev/null || true
  wait 2>/dev/null || true
  echo "[dev] Done."
}
trap cleanup EXIT

# 1. Ensure infra is running
echo "[dev] Starting Postgres + Redis..."
docker compose up postgres redis -d 2>&1 | tail -2

# 2. Prisma generate (fast if already up to date)
echo "[dev] Running prisma generate..."
pnpm db:generate 2>&1 | tail -1

# 3. Start API
echo "[dev] Starting API..."
pnpm dev:api > "$LOG_DIR/api.log" 2>&1 &
PID_API=$!

# 4. Start Web
echo "[dev] Starting Web..."
pnpm dev:web > "$LOG_DIR/web.log" 2>&1 &
PID_WEB=$!

# 5. Wait for API and Web
echo "[dev] Waiting for API and Web..."
for i in $(seq 1 30); do
  if curl -s -o /dev/null http://localhost:4000/health/ready 2>/dev/null && \
     curl -s -o /dev/null http://localhost:3000 2>/dev/null; then
    echo "[dev] API and Web are ready."
    break
  fi
  sleep 1
done

# 6. Start Cloudflare tunnel
echo "[dev] Starting Cloudflare tunnel..."
npx -y cloudflared tunnel --url http://localhost:3000 > "$LOG_DIR/tunnel.log" 2>&1 &
PID_TUNNEL=$!

# 7. Wait for tunnel URL
echo "[dev] Waiting for tunnel URL..."
TUNNEL_URL=""
for i in $(seq 1 30); do
  TUNNEL_URL=$(grep -o 'https://[^ |]*\.trycloudflare\.com' "$LOG_DIR/tunnel.log" 2>/dev/null | head -1 || true)
  if [ -n "$TUNNEL_URL" ]; then
    break
  fi
  sleep 1
done

if [ -z "$TUNNEL_URL" ]; then
  echo "[dev] ERROR: Could not get tunnel URL. Check $LOG_DIR/tunnel.log"
  exit 1
fi

echo "[dev] Tunnel URL: $TUNNEL_URL"

# 8. Update bot .env with tunnel URL and start bot
sed -i "s|^MINI_APP_URL=.*|MINI_APP_URL=$TUNNEL_URL|" apps/bot/.env
echo "[dev] Updated apps/bot/.env with MINI_APP_URL=$TUNNEL_URL"

echo "[dev] Starting Bot..."
pnpm dev:bot > "$LOG_DIR/bot.log" 2>&1 &
PID_BOT=$!

sleep 3

echo ""
echo "============================================="
echo "  90s Match — Dev Environment Running"
echo "============================================="
echo "  API:    http://localhost:4000"
echo "  Web:    http://localhost:3000"
echo "  Tunnel: $TUNNEL_URL"
echo "  Bot:    polling"
echo ""
echo "  Logs:   $LOG_DIR/"
echo "============================================="
echo "  Press Ctrl+C to stop all services"
echo "============================================="
echo ""

# Keep running, tail all logs
tail -f "$LOG_DIR/api.log" "$LOG_DIR/web.log" "$LOG_DIR/bot.log" "$LOG_DIR/tunnel.log" 2>/dev/null
