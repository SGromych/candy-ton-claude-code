# @90s-match/game-core

Deterministic match-3 rules engine for 90s Match. Zero dependencies on Phaser, Telegram SDK, or HTTP.

## Quick Start

```ts
import { GameEngine } from '@90s-match/game-core';

const engine = new GameEngine('seed-string', {
  maxMoves: 20,      // default: 20
  targetScore: 3000,  // default: 3000
});

const state = engine.getState();
// { grid, score, movesLeft, status }

const result = engine.makeMove({ row: 0, col: 0 }, { row: 0, col: 1 });
// { valid, move, cascade, scoreGained, totalScore, movesLeft, status }
```

## API

### `GameEngine`

Main facade. Creates a seeded game session and processes moves.

- `constructor(seed: string, config?: GameConfig)` — creates board from seed
- `getState(): GameState` — current grid, score, moves left, status
- `getGrid(): ReadonlyArray<TileType | null>` — current board
- `makeMove(from, to): MoveResult` — attempt a swap; returns result with cascade info

### `generateBoard(rng): Grid`

Constraint-based board generation: no initial matches, at least one valid move.

### `findMatches(grid): Match[]`

Scans for horizontal and vertical runs of 3+ same tiles.

### `resolveCascades(grid, rng): CascadeResult`

Removes matches, applies gravity, fills empty cells, repeats until stable. Returns all cascade steps with scores.

### `findPossibleMoves(grid): Array<{from, to}>`

Returns all valid moves on the current board.

### `hasPossibleMoves(grid): boolean`

Quick check — returns true if at least one valid move exists.

### `reshuffleUntilPlayable(grid, rng): void`

Shuffles the board until it has no matches and at least one valid move.

### `SeededRandom`

Mulberry32 PRNG seeded by string. Methods: `next()`, `nextInt(max)`, `shuffle(arr)`.

### `scoreForStep(tilesRemoved, cascadeLevel): number`

Score = tilesRemoved × 10 × cascadeLevel.

## Game Rules

- 8×8 grid, 6 tile types
- 20 moves, target score 3000
- Swap adjacent tiles to match 3+ in a row (horizontal/vertical)
- Invalid swaps (no match produced) are rolled back without consuming a move
- Cascades resolve automatically after each valid move
- Board reshuffles when no moves available

## Domain Types

- `TileType` — `'cassette' | 'floppy' | 'gamepad' | 'pager' | 'rollerblade' | 'bubblegum'`
- `BoardPosition` — `{ row, col }`
- `Match` — `{ type, positions[] }`
- `GameStatus` — `'playing' | 'won' | 'lost'`

## Development

```bash
pnpm --filter game-core test        # run tests
pnpm --filter game-core typecheck   # type check
pnpm --filter game-core build       # build
```
