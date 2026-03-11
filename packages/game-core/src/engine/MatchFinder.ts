// Finds all horizontal and vertical matches of 3+ tiles on a board.

import { BOARD_ROWS, BOARD_COLS } from '../domain/Board';
import type { Match } from '../domain/Match';
import type { TileType } from '../domain/Tile';

/** Mutable grid representation used internally by the engine. */
export type Grid = (TileType | null)[];

export function findMatches(grid: Grid): Match[] {
  const matches: Match[] = [];

  // Horizontal
  for (let row = 0; row < BOARD_ROWS; row++) {
    let col = 0;
    while (col < BOARD_COLS) {
      const t = grid[row * BOARD_COLS + col] ?? null;
      if (t === null) {
        col++;
        continue;
      }
      let end = col + 1;
      while (end < BOARD_COLS && grid[row * BOARD_COLS + end] === t) {
        end++;
      }
      if (end - col >= 3) {
        const positions = [];
        for (let c = col; c < end; c++) {
          positions.push({ row, col: c });
        }
        matches.push({ type: t, positions });
      }
      col = end;
    }
  }

  // Vertical
  for (let col = 0; col < BOARD_COLS; col++) {
    let row = 0;
    while (row < BOARD_ROWS) {
      const t = grid[row * BOARD_COLS + col] ?? null;
      if (t === null) {
        row++;
        continue;
      }
      let end = row + 1;
      while (end < BOARD_ROWS && grid[end * BOARD_COLS + col] === t) {
        end++;
      }
      if (end - row >= 3) {
        const positions = [];
        for (let r = row; r < end; r++) {
          positions.push({ row: r, col });
        }
        matches.push({ type: t, positions });
      }
      row = end;
    }
  }

  return matches;
}

/** Returns the set of indices that are part of any match. */
export function matchedIndices(matches: Match[]): Set<number> {
  const set = new Set<number>();
  for (const m of matches) {
    for (const p of m.positions) {
      set.add(p.row * BOARD_COLS + p.col);
    }
  }
  return set;
}
