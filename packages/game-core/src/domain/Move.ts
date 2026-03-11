import type { BoardPosition } from './Board';
import type { CascadeResult } from '../engine/CascadeResolver';

export interface Move {
  readonly from: BoardPosition;
  readonly to: BoardPosition;
  readonly timestamp: number;
}

export type GameStatus = 'playing' | 'won' | 'lost';

export interface MoveResult {
  readonly valid: boolean;
  readonly move: Move;
  readonly cascade: CascadeResult | null;
  readonly scoreGained: number;
  readonly totalScore: number;
  readonly movesLeft: number;
  readonly status: GameStatus;
  readonly reshuffled: boolean;
}
