import type { Tile } from './Tile';

export const BOARD_ROWS = 8;
export const BOARD_COLS = 8;

// Board is a flat array of tiles, indexed row-major: index = row * BOARD_COLS + col
export type BoardGrid = ReadonlyArray<Tile>;

export interface BoardPosition {
  readonly row: number;
  readonly col: number;
}

export function positionToIndex(pos: BoardPosition): number {
  return pos.row * BOARD_COLS + pos.col;
}

export function indexToPosition(index: number): BoardPosition {
  return {
    row: Math.floor(index / BOARD_COLS),
    col: index % BOARD_COLS,
  };
}

export function isValidPosition(pos: BoardPosition): boolean {
  return pos.row >= 0 && pos.row < BOARD_ROWS && pos.col >= 0 && pos.col < BOARD_COLS;
}

export function areAdjacent(a: BoardPosition, b: BoardPosition): boolean {
  const rowDiff = Math.abs(a.row - b.row);
  const colDiff = Math.abs(a.col - b.col);
  return (rowDiff === 1 && colDiff === 0) || (rowDiff === 0 && colDiff === 1);
}
