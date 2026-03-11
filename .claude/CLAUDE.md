
# CLAUDE.md
## Project

Project name: **90s Match**

Type: **Telegram Mini App match-3 game**

Architecture:

- **Frontend:** Vite + TypeScript + Phaser  
- **Backend:** Fastify + Prisma + PostgreSQL + Redis  
- **Bot:** Telegram bot (grammY or Telegraf)  
- **Game engine:** custom rules engine in `packages/game-core`

Repository uses **pnpm monorepo**.

---

# Repository Structure

Root structure:

apps/
  web        – Telegram Mini App (Phaser client)
  api        – backend API
  bot        – Telegram bot

packages/
  game-core  – deterministic match-3 rules engine
  shared     – shared types and utilities
  ui-contracts – DTO and API contracts

Rules:

- gameplay rules live **only in game-core**
- rendering lives **only in apps/web**
- Telegram SDK usage lives **only in telegram adapter layer**
- database access lives **only in apps/api**

Never violate these boundaries.

---

# Core Architecture Rules

## Rule 1 — Game rules location

All game mechanics must live in:

packages/game-core

Includes:

- board generation
- move validation
- match detection
- cascades
- reshuffle
- scoring
- win/lose rules

Never implement these rules inside Phaser scenes.

---

## Rule 2 — Phaser is rendering only

`apps/web` must only contain:

- rendering
- input handling
- animation
- scene transitions
- UI (HUD, overlays)

Phaser scenes must **not contain business logic**.

They must call functions from `game-core`.

---

## Rule 3 — Telegram SDK isolation

Telegram SDK usage must exist only in:

apps/web/src/telegram

Never import Telegram SDK in:

- game-core
- API
- shared packages

---

## Rule 4 — Backend validation

Telegram authentication must be validated **only on backend**.

Frontend must never trust Telegram identity.

Auth flow:

Telegram initData
→ frontend
→ backend validation
→ session token

---

## Rule 5 — Deterministic gameplay

Game engine must be deterministic when using a seed.

Game session flow:

backend generates seed
→ frontend creates board using seed
→ gameplay happens
→ result submitted

Do not introduce randomness without seed.

---

# TypeScript Rules

Use strict mode.

Never introduce:

any

unless absolutely necessary.

Use:

- explicit types
- DTO validation (Zod)
- typed API client

---

# API Rules

All API endpoints must follow structure:

/v1/<resource>

Examples:

POST /v1/auth/telegram
POST /v1/game-sessions
POST /v1/game-sessions/:id/finish
GET /v1/leaderboard/global
POST /v1/telemetry/batch

All request and response objects must have:

- DTO types
- validation schemas

---

# Game Session Model

Backend owns game lifecycle.

Flow:

start session
→ backend generates seed
→ client plays
→ client submits result
→ backend verifies
→ score stored

Client must not generate authoritative scores.

---

# Code Quality

Before finishing a task:

Run:

pnpm lint
pnpm typecheck

For game-core changes also run:

pnpm test

Do not leave broken types.

---

# Development Commands

Install dependencies

pnpm install

Run web client

pnpm --filter web dev

Run API

pnpm --filter api dev

Run bot

pnpm --filter bot dev

---

# Forbidden Changes

Claude must never:

- move gameplay logic into Phaser
- bypass backend auth validation
- add database access in frontend
- add Telegram SDK to shared packages
- introduce global mutable state
- break deterministic seed gameplay

---

# Definition of Done

A task is finished when:

1. code compiles
2. TypeScript types pass
3. architecture boundaries are respected
4. documentation updated if needed
5. no logic duplicated between layers

---

# When Unsure

If a change risks breaking architecture:

Stop and propose a design before coding.

Do not improvise structural changes.

---

## Repo Map

Key files

apps/web/src/game/scenes
apps/web/src/telegram
packages/game-core/src
apps/api/src/modules