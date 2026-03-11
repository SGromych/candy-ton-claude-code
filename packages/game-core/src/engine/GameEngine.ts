// GameEngine — main facade for the match-3 rules engine.
// Manages game session state: board, score, moves, status.

import { areAdjacent, positionToIndex } from '../domain/Board';
import type { BoardPosition } from '../domain/Board';
import type { GameStatus, MoveResult } from '../domain/Move';
import type { TileType } from '../domain/Tile';
import { generateBoard, reshuffleUntilPlayable } from './BoardGenerator';
import { resolveCascades } from './CascadeResolver';
import type { Grid } from './MatchFinder';
import { findMatches } from './MatchFinder';
import { hasPossibleMoves } from './PossibleMoves';
import { SeededRandom } from './SeededRandom';

export const DEFAULT_MAX_MOVES = 20;
export const DEFAULT_TARGET_SCORE = 3000;

export interface GameConfig {
  readonly maxMoves?: number;
  readonly targetScore?: number;
}

export interface GameState {
  readonly grid: ReadonlyArray<TileType | null>;
  readonly score: number;
  readonly movesLeft: number;
  readonly status: GameStatus;
}

export class GameEngine {
  private readonly rng: SeededRandom;
  private readonly grid: Grid;
  private score: number = 0;
  private movesLeft: number;
  private status: GameStatus = 'playing';
  private readonly targetScore: number;

  constructor(seed: string, config?: GameConfig) {
    this.rng = new SeededRandom(seed);
    this.movesLeft = config?.maxMoves ?? DEFAULT_MAX_MOVES;
    this.targetScore = config?.targetScore ?? DEFAULT_TARGET_SCORE;
    this.grid = generateBoard(this.rng);
  }

  getState(): GameState {
    return {
      grid: [...this.grid],
      score: this.score,
      movesLeft: this.movesLeft,
      status: this.status,
    };
  }

  getGrid(): ReadonlyArray<TileType | null> {
    return this.grid;
  }

  /**
   * Attempt a move by swapping two adjacent tiles.
   * Returns MoveResult with cascade info and updated game state.
   */
  makeMove(from: BoardPosition, to: BoardPosition): MoveResult {
    const move = { from, to, timestamp: Date.now() };

    if (this.status !== 'playing') {
      return this.invalidResult(move);
    }

    if (!areAdjacent(from, to)) {
      return this.invalidResult(move);
    }

    const i1 = positionToIndex(from);
    const i2 = positionToIndex(to);

    // Swap
    const tmp = this.grid[i1];
    this.grid[i1] = this.grid[i2];
    this.grid[i2] = tmp;

    // Check if swap produces matches
    const matches = findMatches(this.grid);
    if (matches.length === 0) {
      // Invalid swap — roll back, no move consumed
      this.grid[i2] = this.grid[i1];
      this.grid[i1] = tmp;
      return this.invalidResult(move);
    }

    // Valid move — consume it
    this.movesLeft--;

    // Resolve cascades (includes the initial matches)
    const cascade = resolveCascades(this.grid, this.rng);
    this.score += cascade.totalScore;

    // Update status
    this.updateStatus();

    // Reshuffle if no moves and still playing
    let reshuffled = false;
    if (this.status === 'playing' && !hasPossibleMoves(this.grid)) {
      reshuffleUntilPlayable(this.grid, this.rng);
      reshuffled = true;
    }

    return {
      valid: true,
      move,
      cascade,
      scoreGained: cascade.totalScore,
      totalScore: this.score,
      movesLeft: this.movesLeft,
      status: this.status,
      reshuffled,
    };
  }

  private updateStatus(): void {
    if (this.score >= this.targetScore) {
      this.status = 'won';
    } else if (this.movesLeft <= 0) {
      this.status = 'lost';
    }
  }

  private invalidResult(move: { from: BoardPosition; to: BoardPosition; timestamp: number }): MoveResult {
    return {
      valid: false,
      move,
      cascade: null,
      scoreGained: 0,
      totalScore: this.score,
      movesLeft: this.movesLeft,
      status: this.status,
      reshuffled: false,
    };
  }
}
