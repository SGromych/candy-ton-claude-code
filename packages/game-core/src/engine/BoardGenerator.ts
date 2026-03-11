// Board generator — creates a valid starting board:
// - No initial matches (3+ in a row)
// - At least one possible move
// Uses seeded RNG for determinism.

import { BOARD_ROWS, BOARD_COLS } from '../domain/Board';
import { TILE_TYPES, type TileType } from '../domain/Tile';
import { findMatches, type Grid } from './MatchFinder';
import { hasPossibleMoves } from './PossibleMoves';
import { SeededRandom } from './SeededRandom';

const MAX_ATTEMPTS = 100;

/**
 * Generate an initial board with no matches and at least one valid move.
 */
export function generateBoard(rng: SeededRandom): Grid {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const grid = generateNoMatchesBoard(rng);

    if (hasPossibleMoves(grid)) {
      return grid;
    }
  }

  // Fallback: generate a board with no-match constraint, shuffle until moves exist
  const grid = generateNoMatchesBoard(rng);
  reshuffleUntilPlayable(grid, rng);
  return grid;
}

/**
 * Generate a board where no 3-in-a-row exists.
 * Uses constraint: for each cell, pick a tile that doesn't form a match
 * with the two cells to the left or two cells above.
 */
function generateNoMatchesBoard(rng: SeededRandom): Grid {
  const grid: (TileType | null)[] = new Array<TileType | null>(BOARD_ROWS * BOARD_COLS).fill(null);

  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      const forbidden = new Set<TileType>();

      // Check two to the left
      if (col >= 2) {
        const a = grid[row * BOARD_COLS + (col - 1)];
        const b = grid[row * BOARD_COLS + (col - 2)];
        if (a !== null && a === b) {
          forbidden.add(a);
        }
      }

      // Check two above
      if (row >= 2) {
        const a = grid[(row - 1) * BOARD_COLS + col];
        const b = grid[(row - 2) * BOARD_COLS + col];
        if (a !== null && a === b) {
          forbidden.add(a);
        }
      }

      const allowed = TILE_TYPES.filter((t) => !forbidden.has(t));
      grid[row * BOARD_COLS + col] = allowed[rng.nextInt(allowed.length)]!;
    }
  }

  return grid as Grid;
}

/**
 * Reshuffle until the board is playable (has moves, no matches).
 * Called from the engine when no moves exist.
 */
export function reshuffleUntilPlayable(grid: Grid, rng: SeededRandom): void {
  const mutableGrid = grid as TileType[];

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    rng.shuffle(mutableGrid);

    // Remove any accidental matches by re-running the constraint generator
    if (findMatches(grid).length === 0 && hasPossibleMoves(grid)) {
      return;
    }
  }

  // Hard fallback: rebuild via constraint-based generation
  const fresh = generateNoMatchesBoard(rng);
  for (let i = 0; i < grid.length; i++) {
    (grid as TileType[])[i] = fresh[i] as TileType;
  }
}
