# 90s Match — Web Client

Telegram Mini App frontend: Vite + TypeScript + Phaser 3.

## Quick Start

```bash
cp .env.example .env
pnpm install
pnpm --filter web dev
# → http://localhost:3000
```

## Scripts

| Command | Description |
|---------|-------------|
| `pnpm --filter web dev` | Vite dev server (port 3000) |
| `pnpm --filter web build` | Production build to `dist/` |
| `pnpm --filter web typecheck` | TypeScript check |
| `pnpm --filter web preview` | Preview production build |

## Auth Bootstrap Flow

```
┌─────────────┐     ┌──────────────┐     ┌──────────────────┐     ┌────────┐
│  main.ts    │────▶│ bootstrap.ts │────▶│ initTelegram()   │────▶│ isTMA? │
└─────────────┘     └──────────────┘     └──────────────────┘     └───┬────┘
                                                                      │
                                    ┌─────────────────────────────────┼─────────────┐
                                    │ YES (Telegram)                  │ NO (dev)    │
                                    ▼                                 ▼             │
                          ┌──────────────────┐            ┌──────────────────┐      │
                          │ authenticate()   │            │ setDevModeAuth() │      │
                          │ POST /v1/auth/   │            │ mock user/flags  │      │
                          │   telegram       │            └────────┬─────────┘      │
                          └────────┬─────────┘                     │               │
                                   │                               │               │
                                   ▼                               ▼               │
                          ┌──────────────────┐            ┌──────────────────┐      │
                          │ gameStore ← {    │            │ gameStore ← {    │      │
                          │   token,         │            │   user: DevMock, │      │
                          │   user,          │            │   isDevMode: T   │      │
                          │   featureFlags,  │            │   token: null    │      │
                          │   tokenExpiresAt │            │ }                │      │
                          │ }                │            └────────┬─────────┘      │
                          └────────┬─────────┘                     │               │
                                   │                               │               │
                                   └───────────────┬───────────────┘               │
                                                   ▼                               │
                                          ┌─────────────────┐                      │
                                          │ new Phaser.Game │◀─────────────────────┘
                                          │ Boot→Preload→   │
                                          │ MainMenu        │
                                          └─────────────────┘
```

### Key points

- **initDataRaw** comes from Telegram adapter, never constructed by frontend
- **Token** stored in `gameStore.token`, auto-attached by `apiClient` on subsequent requests
- **Token expiry** tracked via `gameStore.tokenExpiresAt`, checked by `isAuthenticated()`
- **Dev mode** populates a mock user so scenes render without null checks
- **Auth errors in Telegram mode** → shown in `#error` div, Phaser does NOT start
- **Scenes** read from `gameStore` — they never call auth or Telegram SDK directly

## Telegram Integration Layer

All Telegram SDK code lives in `src/telegram/`. No other file may import `@tma.js/sdk`.

### Module map

| Module | Responsibility |
|--------|---------------|
| `init.ts` | Detects environment, orchestrates init of all modules |
| `launchParams.ts` | Captures and stores launch params at startup |
| `theme.ts` | Theme colors, dark mode detection, live listening |
| `viewport.ts` | Expand viewport, track dimensions |
| `backButton.ts` | Show/hide Back Button, register click handler |
| `swipeBehavior.ts` | Lock/unlock swipe-to-close during gameplay |
| `haptics.ts` | Haptic feedback (light/medium/heavy/success/error/selection) |
| `mock.ts` | Dev-mode defaults for all modules |
| `types.ts` | Shared types (TelegramUser, LaunchData, ThemeColors, etc.) |
| `index.ts` | Public facade — re-exports everything |

### Dev mode vs Telegram mode

| | Dev mode | Telegram mode |
|---|---------|---------------|
| Detection | `isTMA()` returns false | `isTMA()` returns true |
| initDataRaw | empty string `""` | real Telegram payload |
| Auth | skipped (Phaser still starts) | POST /v1/auth/telegram |
| Haptics | no-op | real tactile feedback |
| Viewport | fixed 390×844 | real device dimensions |
| Back button | no-op | native Telegram button |
| Theme | hardcoded dark palette | live Telegram colors |
| Swipe close | no-op | lock/unlock confirmation |

### Usage from scenes or services

```ts
// Always import from the facade, never from @tma.js/sdk
import { hapticLight, getThemeColors, lockSwipeClose } from '../../telegram';

// In a Phaser scene:
hapticLight();                    // tactile tap
const colors = getThemeColors();  // current palette
lockSwipeClose();                 // prevent dismissal during gameplay
```

## Local Gameplay Flow

The game is fully playable in dev mode (`pnpm --filter web dev`) without Telegram or backend.

### Scene chain

```
Boot → Preload → MainMenu → Game → Result
                    ↑                  │
                    └──────────────────┘
```

### GameScene loop

```
1. GameEngine initialized with dev seed
2. 8×8 board rendered from engine.getGrid()
3. Player taps tile A → highlight
4. Player taps tile B (adjacent) → lock input
   ├─ engine.makeMove(A, B)
   ├─ invalid? → swap animation → rollback → unlock
   └─ valid?   → swap animation
                → match removal animation (fade+scale)
                → gravity + refill animation
                → reshuffle overlay (if no moves left on board)
                → sync HUD (score, moves, target)
                → won/lost? → Result scene
                → unlock input
5. Result scene: final score, Play Again / Menu buttons
```

### What works locally

| Feature | Status |
|---------|--------|
| Board generation (8×8, 6 tile types) | Done |
| Tile selection + swap | Done |
| Move validation (game-core) | Done |
| Invalid move rollback animation | Done |
| Match detection + removal animation | Done |
| Gravity + refill animation | Done |
| Cascade resolution | Done |
| Scoring (HUD updates live) | Done |
| Move limit (20 moves) | Done |
| Win detection (score >= 3000) | Done |
| Lose detection (moves exhausted) | Done |
| Result scene (win/lose overlay) | Done |
| Play Again + Menu navigation | Done |
| Reshuffle when no moves available | Done |
| Input lock during animations | Done |
| Asset preloading with progress bar | Done |

## Architecture rules

- Telegram SDK → only in `src/telegram/`
- Game rules → only from `@90s-match/game-core`
- Scenes contain rendering only, no business logic
- API calls go through `src/services/api/`
