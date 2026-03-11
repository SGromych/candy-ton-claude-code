// Cascade resolver — removes matches, applies gravity, fills from top, repeats.
// Returns a list of cascade steps for animation purposes.

import { BOARD_ROWS, BOARD_COLS } from '../domain/Board';
import type { Match } from '../domain/Match';
import { TILE_TYPES } from '../domain/Tile';
import { findMatches, matchedIndices, type Grid } from './MatchFinder';
import { scoreForStep } from './Scoring';
import { SeededRandom } from './SeededRandom';

export interface CascadeStep {
  readonly matches: ReadonlyArray<Match>;
  readonly removedCount: number;
  readonly cascadeLevel: number;
  readonly scoreGained: number;
}

export interface CascadeResult {
  readonly grid: Grid;
  readonly steps: ReadonlyArray<CascadeStep>;
  readonly totalScore: number;
  readonly totalRemoved: number;
}

/**
 * Resolve all cascades on the given grid.
 * Mutates `grid` in place and returns the cascade steps.
 */
export function resolveCascades(grid: Grid, rng: SeededRandom): CascadeResult {
  const steps: CascadeStep[] = [];
  let totalScore = 0;
  let totalRemoved = 0;
  let cascadeLevel = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const matches = findMatches(grid);
    if (matches.length === 0) break;

    const indices = matchedIndices(matches);
    const removedCount = indices.size;

    // Remove matched tiles
    for (const idx of indices) {
      grid[idx] = null;
    }

    // Gravity — drop tiles down within each column
    applyGravity(grid);

    // Fill empty cells from top with new random tiles
    fillEmpty(grid, rng);

    const score = scoreForStep(removedCount, cascadeLevel);
    totalScore += score;
    totalRemoved += removedCount;

    steps.push({
      matches,
      removedCount,
      cascadeLevel,
      scoreGained: score,
    });

    cascadeLevel++;
  }

  return { grid, steps, totalScore, totalRemoved };
}

/** Drop tiles down within each column to fill nulls. */
function applyGravity(grid: Grid): void {
  for (let col = 0; col < BOARD_COLS; col++) {
    // Collect non-null tiles from bottom to top
    let writeRow = BOARD_ROWS - 1;
    for (let row = BOARD_ROWS - 1; row >= 0; row--) {
      const idx = row * BOARD_COLS + col;
      if (grid[idx] !== null) {
        const writeIdx = writeRow * BOARD_COLS + col;
        grid[writeIdx] = grid[idx];
        if (writeRow !== row) {
          grid[idx] = null;
        }
        writeRow--;
      }
    }
    // Fill remaining top rows with null
    for (let row = writeRow; row >= 0; row--) {
      grid[row * BOARD_COLS + col] = null;
    }
  }
}

/** Fill null cells with random tiles. */
function fillEmpty(grid: Grid, rng: SeededRandom): void {
  for (let i = 0; i < grid.length; i++) {
    if (grid[i] === null) {
      grid[i] = TILE_TYPES[rng.nextInt(TILE_TYPES.length)]!;
    }
  }
}
