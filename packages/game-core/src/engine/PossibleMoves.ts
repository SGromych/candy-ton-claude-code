// Detects whether any valid moves exist on the board.
// A valid move = swapping two adjacent tiles produces at least one match.

import { BOARD_ROWS, BOARD_COLS } from '../domain/Board';
import type { BoardPosition } from '../domain/Board';
import { findMatches, type Grid } from './MatchFinder';

/** Check if swapping (r1,c1)↔(r2,c2) produces at least one match. */
function swapProducesMatch(grid: Grid, i1: number, i2: number): boolean {
  // Swap
  const tmp = grid[i1];
  grid[i1] = grid[i2];
  grid[i2] = tmp;

  const hasMatch = findMatches(grid).length > 0;

  // Swap back
  grid[i2] = grid[i1];
  grid[i1] = tmp;

  return hasMatch;
}

/** Returns all valid moves, or empty array if none exist. */
export function findPossibleMoves(grid: Grid): Array<{ from: BoardPosition; to: BoardPosition }> {
  const moves: Array<{ from: BoardPosition; to: BoardPosition }> = [];

  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      const idx = row * BOARD_COLS + col;

      // Check right neighbor
      if (col + 1 < BOARD_COLS) {
        const rightIdx = row * BOARD_COLS + (col + 1);
        if (grid[idx] !== grid[rightIdx] && swapProducesMatch(grid, idx, rightIdx)) {
          moves.push({ from: { row, col }, to: { row, col: col + 1 } });
        }
      }

      // Check bottom neighbor
      if (row + 1 < BOARD_ROWS) {
        const bottomIdx = (row + 1) * BOARD_COLS + col;
        if (grid[idx] !== grid[bottomIdx] && swapProducesMatch(grid, idx, bottomIdx)) {
          moves.push({ from: { row, col }, to: { row: row + 1, col } });
        }
      }
    }
  }

  return moves;
}

/** Quick check — returns true if at least one valid move exists. */
export function hasPossibleMoves(grid: Grid): boolean {
  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      const idx = row * BOARD_COLS + col;

      if (col + 1 < BOARD_COLS) {
        const rightIdx = row * BOARD_COLS + (col + 1);
        if (grid[idx] !== grid[rightIdx] && swapProducesMatch(grid, idx, rightIdx)) {
          return true;
        }
      }

      if (row + 1 < BOARD_ROWS) {
        const bottomIdx = (row + 1) * BOARD_COLS + col;
        if (grid[idx] !== grid[bottomIdx] && swapProducesMatch(grid, idx, bottomIdx)) {
          return true;
        }
      }
    }
  }

  return false;
}
