import { describe, it, expect } from 'vitest';
import { BOARD_ROWS, BOARD_COLS } from '../../domain/Board';
import { TILE_TYPES } from '../../domain/Tile';
import { findMatches, type Grid } from '../MatchFinder';
import { hasPossibleMoves } from '../PossibleMoves';
import { SeededRandom } from '../SeededRandom';
import { generateBoard, reshuffleUntilPlayable } from '../BoardGenerator';
import { resolveCascades } from '../CascadeResolver';
import { scoreForStep, POINTS_PER_TILE } from '../Scoring';
import { GameEngine, DEFAULT_MAX_MOVES } from '../GameEngine';

const GRID_SIZE = BOARD_ROWS * BOARD_COLS;

describe('SeededRandom', () => {
  it('produces deterministic results for the same seed', () => {
    const rng1 = new SeededRandom('test-seed');
    const rng2 = new SeededRandom('test-seed');
    const values1 = Array.from({ length: 20 }, () => rng1.next());
    const values2 = Array.from({ length: 20 }, () => rng2.next());
    expect(values1).toEqual(values2);
  });

  it('produces different results for different seeds', () => {
    const rng1 = new SeededRandom('seed-a');
    const rng2 = new SeededRandom('seed-b');
    const v1 = Array.from({ length: 10 }, () => rng1.next());
    const v2 = Array.from({ length: 10 }, () => rng2.next());
    expect(v1).not.toEqual(v2);
  });
});

describe('Board generation', () => {
  it('generates a board with no initial matches', () => {
    const rng = new SeededRandom('gen-test-1');
    const grid = generateBoard(rng);

    expect(grid).toHaveLength(GRID_SIZE);
    const matches = findMatches(grid);
    expect(matches).toHaveLength(0);
  });

  it('generates a board with at least one possible move', () => {
    const rng = new SeededRandom('gen-test-2');
    const grid = generateBoard(rng);

    expect(hasPossibleMoves(grid)).toBe(true);
  });

  it('fills all cells with valid tile types', () => {
    const rng = new SeededRandom('gen-test-3');
    const grid = generateBoard(rng);

    for (let i = 0; i < GRID_SIZE; i++) {
      expect(TILE_TYPES).toContain(grid[i]);
    }
  });

  it('produces the same board for the same seed', () => {
    const grid1 = generateBoard(new SeededRandom('deterministic'));
    const grid2 = generateBoard(new SeededRandom('deterministic'));
    expect([...grid1]).toEqual([...grid2]);
  });
});

describe('MatchFinder', () => {
  it('detects horizontal matches of 3+', () => {
    const grid: Grid = new Array(GRID_SIZE).fill('cassette');
    // Set row 0 to: AAA BBB CC
    grid[0] = 'floppy';
    grid[1] = 'floppy';
    grid[2] = 'floppy';
    grid[3] = 'gamepad';
    grid[4] = 'gamepad';
    grid[5] = 'gamepad';
    grid[6] = 'pager';
    grid[7] = 'pager';
    // Clear rest of row 0 matches by varying
    for (let row = 1; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        grid[row * BOARD_COLS + col] = TILE_TYPES[(row + col) % TILE_TYPES.length]!;
      }
    }

    const matches = findMatches(grid);
    const row0Matches = matches.filter((m) => m.positions[0]!.row === 0);
    expect(row0Matches.length).toBeGreaterThanOrEqual(2);
  });

  it('detects vertical matches of 3+', () => {
    const grid: Grid = new Array(GRID_SIZE).fill(null);
    // Fill with non-matching pattern
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        grid[row * BOARD_COLS + col] = TILE_TYPES[(row + col) % TILE_TYPES.length]!;
      }
    }
    // Force a vertical match in col 0
    grid[0 * BOARD_COLS + 0] = 'bubblegum';
    grid[1 * BOARD_COLS + 0] = 'bubblegum';
    grid[2 * BOARD_COLS + 0] = 'bubblegum';

    const matches = findMatches(grid);
    const colMatch = matches.find(
      (m) => m.type === 'bubblegum' && m.positions.every((p) => p.col === 0),
    );
    expect(colMatch).toBeDefined();
    expect(colMatch!.positions).toHaveLength(3);
  });
});

describe('Scoring', () => {
  it('calculates score as tiles * POINTS_PER_TILE * cascadeLevel', () => {
    expect(scoreForStep(3, 1)).toBe(3 * POINTS_PER_TILE * 1);
    expect(scoreForStep(5, 2)).toBe(5 * POINTS_PER_TILE * 2);
    expect(scoreForStep(4, 3)).toBe(4 * POINTS_PER_TILE * 3);
  });
});

describe('Cascade resolution', () => {
  it('resolves matches and fills empty cells', () => {
    const rng = new SeededRandom('cascade-test');
    // Create a grid with a horizontal match in row 0
    const grid: Grid = new Array(GRID_SIZE).fill(null);
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        grid[row * BOARD_COLS + col] = TILE_TYPES[(row * 2 + col) % TILE_TYPES.length]!;
      }
    }
    // Force match
    grid[0] = 'cassette';
    grid[1] = 'cassette';
    grid[2] = 'cassette';

    const result = resolveCascades(grid, rng);
    expect(result.steps.length).toBeGreaterThanOrEqual(1);
    expect(result.totalScore).toBeGreaterThan(0);
    expect(result.totalRemoved).toBeGreaterThanOrEqual(3);

    // After resolve, no matches should remain
    expect(findMatches(grid)).toHaveLength(0);
    // No nulls should remain
    for (let i = 0; i < GRID_SIZE; i++) {
      expect(grid[i]).not.toBeNull();
    }
  });
});

describe('GameEngine — valid move', () => {
  it('processes a valid swap that produces a match', () => {
    // Try multiple seeds to find one that allows a move
    const seeds = ['move-test-1', 'move-test-2', 'move-test-3', 'move-test-4', 'move-test-5'];
    let madeValidMove = false;

    for (const seed of seeds) {
      const engine = new GameEngine(seed);
      const state = engine.getState();
      expect(state.movesLeft).toBe(DEFAULT_MAX_MOVES);
      expect(state.score).toBe(0);
      expect(state.status).toBe('playing');

      // Find a valid move by brute force on the grid
      for (let row = 0; row < BOARD_ROWS && !madeValidMove; row++) {
        for (let col = 0; col < BOARD_COLS && !madeValidMove; col++) {
          // Try right swap
          if (col + 1 < BOARD_COLS) {
            const from = { row, col };
            const to = { row, col: col + 1 };
            const result = engine.makeMove(from, to);
            if (result.valid) {
              expect(result.scoreGained).toBeGreaterThan(0);
              expect(result.movesLeft).toBe(DEFAULT_MAX_MOVES - 1);
              expect(result.cascade).not.toBeNull();
              madeValidMove = true;
            }
          }
          // Try down swap
          if (row + 1 < BOARD_ROWS && !madeValidMove) {
            const from = { row, col };
            const to = { row: row + 1, col };
            const result = engine.makeMove(from, to);
            if (result.valid) {
              expect(result.scoreGained).toBeGreaterThan(0);
              expect(result.movesLeft).toBe(DEFAULT_MAX_MOVES - 1);
              expect(result.cascade).not.toBeNull();
              madeValidMove = true;
            }
          }
        }
      }
      if (madeValidMove) break;
    }

    expect(madeValidMove).toBe(true);
  });
});

describe('GameEngine — invalid move', () => {
  it('rejects non-adjacent swap', () => {
    const engine = new GameEngine('invalid-test');
    const result = engine.makeMove({ row: 0, col: 0 }, { row: 2, col: 2 });
    expect(result.valid).toBe(false);
    expect(result.movesLeft).toBe(DEFAULT_MAX_MOVES);
    expect(result.scoreGained).toBe(0);
  });

  it('rejects swap that produces no match (does not consume move)', () => {
    const engine = new GameEngine('no-match-swap');
    const state = engine.getState();
    const grid = state.grid as Grid;

    // Find two adjacent tiles that are different and swapping them produces no match
    let testedNoMatch = false;
    for (let row = 0; row < BOARD_ROWS && !testedNoMatch; row++) {
      for (let col = 0; col + 1 < BOARD_COLS && !testedNoMatch; col++) {
        if (grid[row * BOARD_COLS + col] !== grid[row * BOARD_COLS + col + 1]) {
          const result = engine.makeMove({ row, col }, { row, col: col + 1 });
          if (!result.valid) {
            expect(result.movesLeft).toBe(DEFAULT_MAX_MOVES);
            testedNoMatch = true;
          }
        }
      }
    }
    expect(testedNoMatch).toBe(true);
  });
});

describe('GameEngine — win/lose', () => {
  it('detects win when score reaches target', () => {
    // Use very low target to guarantee win
    const engine = new GameEngine('win-test', { targetScore: 1, maxMoves: 20 });

    // Find and make one valid move — any match should score >= 30 > 1
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        if (col + 1 < BOARD_COLS) {
          const result = engine.makeMove({ row, col }, { row, col: col + 1 });
          if (result.valid) {
            expect(result.status).toBe('won');
            return;
          }
        }
        if (row + 1 < BOARD_ROWS) {
          const result = engine.makeMove({ row, col }, { row: row + 1, col });
          if (result.valid) {
            expect(result.status).toBe('won');
            return;
          }
        }
      }
    }
  });

  it('detects loss when moves run out without reaching target', () => {
    const engine = new GameEngine('lose-test', { targetScore: 999999, maxMoves: 1 });

    // Make one valid move — score won't reach 999999
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        if (col + 1 < BOARD_COLS) {
          const result = engine.makeMove({ row, col }, { row, col: col + 1 });
          if (result.valid) {
            expect(result.status).toBe('lost');
            expect(result.movesLeft).toBe(0);
            return;
          }
        }
        if (row + 1 < BOARD_ROWS) {
          const result = engine.makeMove({ row, col }, { row: row + 1, col });
          if (result.valid) {
            expect(result.status).toBe('lost');
            expect(result.movesLeft).toBe(0);
            return;
          }
        }
      }
    }
  });

  it('rejects moves after game is over', () => {
    const engine = new GameEngine('over-test', { targetScore: 1, maxMoves: 20 });

    // Win first
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        if (col + 1 < BOARD_COLS) {
          const result = engine.makeMove({ row, col }, { row, col: col + 1 });
          if (result.valid) {
            expect(result.status).toBe('won');
            // Now try another move
            const result2 = engine.makeMove({ row: 0, col: 0 }, { row: 0, col: 1 });
            expect(result2.valid).toBe(false);
            return;
          }
        }
      }
    }
  });
});

describe('Reshuffle', () => {
  it('reshuffleUntilPlayable produces a playable board', () => {
    const rng = new SeededRandom('reshuffle-test');
    const grid = generateBoard(rng);

    reshuffleUntilPlayable(grid, rng);

    expect(findMatches(grid)).toHaveLength(0);
    expect(hasPossibleMoves(grid)).toBe(true);
  });
});
