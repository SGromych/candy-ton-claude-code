import Phaser from 'phaser';
import {
  GameEngine,
  type BoardPosition,
  type MoveResult,
  indexToPosition,
  areAdjacent,
} from '@90s-match/game-core';
import { AssetKey } from '../config/assetManifest';
import { HUD } from '../ui/HUD';
import { BoardRenderer } from '../ui/BoardRenderer';
import { SCENE_RESULT, type ResultSceneData } from './Result';
import { gameStore } from '../../store/gameStore';
import { startSession, finishSession } from '../../services/api/gameSessionService';
import type { FinishGameSessionRequest } from '../../types/api';
import { track } from '../../services/telemetry/telemetryClient';

export const SCENE_GAME = 'Game';

/** Default rules used as fallback when backend is unavailable. */
const FALLBACK_RULES = {
  movesLimit: 20,
  targetScore: 200,
  tileTypes: 6,
};

/**
 * Game scene — orchestrates the board, HUD, and game flow.
 * All business logic is delegated to GameEngine from game-core.
 * This scene only handles rendering, input, and animation sequencing.
 */
export class Game extends Phaser.Scene {
  private hud!: HUD;
  private boardRenderer!: BoardRenderer;
  private engine!: GameEngine;
  private targetScore = FALLBACK_RULES.targetScore;
  private selectedIndex: number | null = null;
  private inputLocked = false;

  // Backend session tracking
  private sessionId: string | null = null;
  private startedAt = 0;
  private moveTrace: Array<{ from: [number, number]; to: [number, number]; t: number }> = [];
  private movesUsed = 0;

  constructor() {
    super({ key: SCENE_GAME });
  }

  create(): void {
    const { width, height } = this.scale;

    // Reset state on scene restart
    this.selectedIndex = null;
    this.inputLocked = false;
    this.sessionId = null;
    this.moveTrace = [];
    this.movesUsed = 0;

    // Background
    this.add
      .image(width / 2, height / 2, AssetKey.BG_MAIN)
      .setDisplaySize(width, height);

    // HUD
    this.hud = new HUD(this);
    this.hud.create();

    // Board renderer
    this.boardRenderer = new BoardRenderer(this);
    this.boardRenderer.create();
    this.boardRenderer.onTileSelected = (index) => this.handleTileSelected(index);

    // Start session — async, render board when ready
    this.initSession();
  }

  // ---------------------------------------------------------------------------
  // Session initialization
  // ---------------------------------------------------------------------------

  private async initSession(): Promise<void> {
    let seed = `dev-${Date.now()}`;
    let movesLimit = FALLBACK_RULES.movesLimit;
    let targetScore = FALLBACK_RULES.targetScore;

    if (!gameStore.isDevMode) {
      try {
        const session = await startSession();
        this.sessionId = session.gameSessionId;
        seed = session.seed;
        movesLimit = session.rules.movesLimit;
        targetScore = session.rules.targetScore;
      } catch (err) {
        console.warn('[Game] Failed to start backend session, falling back to dev mode:', err);
      }
    }

    this.targetScore = targetScore;
    this.startedAt = Date.now();
    this.engine = new GameEngine(seed, { maxMoves: movesLimit, targetScore });

    this.boardRenderer.renderGrid(this.engine.getGrid());
    this.syncHUD();

    track('game_started', { targetScore, movesLimit });
  }

  // ---------------------------------------------------------------------------
  // Input handling
  // ---------------------------------------------------------------------------

  private handleTileSelected(index: number): void {
    if (this.inputLocked || !this.engine) {
      return;
    }

    const state = this.engine.getState();
    if (state.status !== 'playing') {
      return;
    }

    if (this.selectedIndex === null) {
      // First selection
      this.selectedIndex = index;
      this.boardRenderer.select(index);
      return;
    }

    if (this.selectedIndex === index) {
      // Tapped same tile — deselect
      this.selectedIndex = null;
      this.boardRenderer.deselect();
      return;
    }

    const from = indexToPosition(this.selectedIndex);
    const to = indexToPosition(index);

    if (!areAdjacent(from, to)) {
      // Not adjacent — reselect to new tile
      this.selectedIndex = index;
      this.boardRenderer.deselect();
      this.boardRenderer.select(index);
      return;
    }

    // Adjacent tile selected — attempt a move
    this.boardRenderer.deselect();
    const fromIndex = this.selectedIndex;
    this.selectedIndex = null;
    this.processMove(from, to, fromIndex, index);
  }

  // ---------------------------------------------------------------------------
  // Move processing
  // ---------------------------------------------------------------------------

  private processMove(
    from: BoardPosition,
    to: BoardPosition,
    fromIndex: number,
    toIndex: number,
  ): void {
    this.lockInput();

    // Ask game-core to validate and execute the move
    const result: MoveResult = this.engine.makeMove(from, to);

    if (!result.valid) {
      // Invalid move — animate swap then rollback
      track('move_invalid');
      this.animateInvalidMove(fromIndex, toIndex);
      return;
    }

    // Track move for submission
    track('move_valid');
    this.movesUsed++;
    this.moveTrace.push({
      from: [from.row, from.col],
      to: [to.row, to.col],
      t: Date.now() - this.startedAt,
    });

    // Valid move — animate the full cascade sequence
    this.animateValidMove(result, fromIndex, toIndex);
  }

  // ---------------------------------------------------------------------------
  // Animation sequences
  // ---------------------------------------------------------------------------

  private async animateInvalidMove(fromIndex: number, toIndex: number): Promise<void> {
    // Swap forward
    await this.boardRenderer.animateSwap(fromIndex, toIndex);
    // Swap back (rollback)
    await this.boardRenderer.animateSwap(toIndex, fromIndex);
    this.unlockInput();
  }

  private async animateValidMove(
    result: MoveResult,
    fromIndex: number,
    toIndex: number,
  ): Promise<void> {
    // 1. Animate the tile swap
    await this.boardRenderer.animateSwap(fromIndex, toIndex);

    // 2. Animate cascade: remove first-step matches, then gravity + refill.
    // engine.getGrid() returns only the FINAL grid after all cascade steps,
    // so we animate the first step's removal and snap to the final state.
    const cascade = result.cascade;
    if (cascade && cascade.steps.length > 0) {
      track('cascade_started', { steps: cascade.steps.length });
      await this.boardRenderer.animateRemoveMatches(cascade.steps[0].matches);
      await this.boardRenderer.animateGravityAndRefill(this.engine.getGrid());
    }

    // 3. Handle reshuffle if board had no valid moves
    if (result.reshuffled) {
      track('reshuffle_triggered');
      await this.boardRenderer.showShuffleOverlay();
      this.boardRenderer.renderGrid(this.engine.getGrid());
    }

    // 4. Sync the final grid and HUD
    this.boardRenderer.renderGrid(this.engine.getGrid());
    this.syncHUD();

    // 5. Check for game end
    if (result.status === 'won' || result.status === 'lost') {
      this.finishGame(result.status === 'won', result.totalScore);
      return;
    }

    this.unlockInput();
  }

  // ---------------------------------------------------------------------------
  // State sync
  // ---------------------------------------------------------------------------

  private syncHUD(): void {
    const state = this.engine.getState();
    this.hud.update({
      score: state.score,
      targetScore: this.targetScore,
      movesLeft: state.movesLeft,
    });
  }

  private lockInput(): void {
    this.inputLocked = true;
    this.boardRenderer.setInputEnabled(false);
  }

  private unlockInput(): void {
    this.inputLocked = false;
    this.boardRenderer.setInputEnabled(true);
  }

  private async finishGame(won: boolean, finalScore: number): Promise<void> {
    track(won ? 'game_won' : 'game_lost', { finalScore, movesUsed: this.movesUsed });
    const resultData: ResultSceneData = { won, finalScore };

    // Submit result to backend if we have a session
    if (this.sessionId) {
      try {
        const payload: FinishGameSessionRequest = {
          finalScore,
          movesUsed: this.movesUsed,
          win: won,
          durationMs: Date.now() - this.startedAt,
          moveTrace: this.moveTrace,
          clientMeta: { appVersion: '1.0.0' },
        };

        const res = await finishSession(this.sessionId, payload);
        resultData.bestScoreUpdated = res.bestScoreUpdated;
        resultData.bestScore = res.bestScore;
      } catch (err) {
        console.warn('[Game] Failed to submit result to backend:', err);
      }
    }

    this.scene.start(SCENE_RESULT, resultData);
  }
}
