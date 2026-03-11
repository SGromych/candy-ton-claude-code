import type Phaser from 'phaser';
import {
  BOARD_ROWS,
  BOARD_COLS,
  type TileType,
  type Match,
  indexToPosition,
  positionToIndex,
} from '@90s-match/game-core';
import { AssetKey, TILE_TYPE_TO_ASSET } from '../config/assetManifest';

/** Layout constants for the 8x8 board. */
const BOARD_TOP = 130;
const BOARD_PADDING = 10;

/** Animation durations (ms). */
const SWAP_DURATION = 180;
const REMOVE_DURATION = 250;
const DROP_DURATION = 150;
const REFILL_DURATION = 200;

/**
 * BoardRenderer — renders the 8x8 match-3 grid with animations.
 * Does NOT contain game logic — only visual representation and tweens.
 */
export class BoardRenderer {
  private scene: Phaser.Scene;
  private tileSprites: Array<Phaser.GameObjects.Image | null> = [];
  private cellSize = 0;
  private boardX = 0;
  private boardY = BOARD_TOP;
  private selectionHighlight: Phaser.GameObjects.Image | null = null;
  private inputEnabled = true;

  /** Callback wired by GameScene for tile clicks. */
  onTileSelected: ((index: number) => void) | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  create(): void {
    const { width } = this.scene.scale;
    const boardWidth = width - BOARD_PADDING * 2;
    this.cellSize = Math.floor(boardWidth / BOARD_COLS);
    this.boardX = (width - this.cellSize * BOARD_COLS) / 2;

    // Board background
    const bgWidth = this.cellSize * BOARD_COLS + 8;
    const bgHeight = this.cellSize * BOARD_ROWS + 8;
    this.scene.add
      .image(
        this.boardX + (this.cellSize * BOARD_COLS) / 2,
        this.boardY + (this.cellSize * BOARD_ROWS) / 2,
        AssetKey.BG_BOARD,
      )
      .setDisplaySize(bgWidth, bgHeight);

    // Draw cell grid
    for (let row = 0; row < BOARD_ROWS; row++) {
      for (let col = 0; col < BOARD_COLS; col++) {
        const { x, y } = this.cellCenter(row, col);
        this.scene.add
          .image(x, y, AssetKey.TILE_CELL)
          .setDisplaySize(this.cellSize - 2, this.cellSize - 2);
      }
    }

    // Selection highlight (hidden initially)
    this.selectionHighlight = this.scene.add
      .image(0, 0, AssetKey.TILE_SELECTED)
      .setDisplaySize(this.cellSize - 2, this.cellSize - 2)
      .setVisible(false)
      .setDepth(5);

    // Initialize empty sprite slots
    this.tileSprites = new Array<Phaser.GameObjects.Image | null>(
      BOARD_ROWS * BOARD_COLS,
    ).fill(null);
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  /** Full grid render — destroy all sprites and recreate from grid state. */
  renderGrid(grid: ReadonlyArray<TileType | null>): void {
    for (const sprite of this.tileSprites) {
      sprite?.destroy();
    }
    this.tileSprites = [];

    for (let i = 0; i < BOARD_ROWS * BOARD_COLS; i++) {
      const tileType = grid[i];
      if (tileType === null || tileType === undefined) {
        this.tileSprites.push(null);
        continue;
      }
      this.tileSprites.push(this.createTileSprite(i, tileType));
    }
  }

  // ---------------------------------------------------------------------------
  // Selection
  // ---------------------------------------------------------------------------

  select(index: number): void {
    const pos = indexToPosition(index);
    const { x, y } = this.cellCenter(pos.row, pos.col);
    if (this.selectionHighlight) {
      this.selectionHighlight.setPosition(x, y).setVisible(true);
    }
  }

  deselect(): void {
    this.selectionHighlight?.setVisible(false);
  }

  // ---------------------------------------------------------------------------
  // Input control
  // ---------------------------------------------------------------------------

  setInputEnabled(enabled: boolean): void {
    this.inputEnabled = enabled;
  }

  // ---------------------------------------------------------------------------
  // Animations
  // ---------------------------------------------------------------------------

  /** Animate two tiles swapping positions. Returns when animation completes. */
  animateSwap(indexA: number, indexB: number): Promise<void> {
    const spriteA = this.tileSprites[indexA];
    const spriteB = this.tileSprites[indexB];
    if (!spriteA || !spriteB) {
      return Promise.resolve();
    }

    const posA = indexToPosition(indexA);
    const posB = indexToPosition(indexB);
    const targetA = this.cellCenter(posB.row, posB.col);
    const targetB = this.cellCenter(posA.row, posA.col);

    return new Promise((resolve) => {
      let completed = 0;
      const onComplete = (): void => {
        completed++;
        if (completed >= 2) {
          // Swap sprite references in the array
          this.tileSprites[indexA] = spriteB;
          this.tileSprites[indexB] = spriteA;
          resolve();
        }
      };

      this.scene.tweens.add({
        targets: spriteA,
        x: targetA.x,
        y: targetA.y,
        duration: SWAP_DURATION,
        ease: 'Quad.easeInOut',
        onComplete,
      });

      this.scene.tweens.add({
        targets: spriteB,
        x: targetB.x,
        y: targetB.y,
        duration: SWAP_DURATION,
        ease: 'Quad.easeInOut',
        onComplete,
      });
    });
  }

  /** Animate matched tiles disappearing (scale down + fade). */
  animateRemoveMatches(matches: ReadonlyArray<Match>): Promise<void> {
    const indices = new Set<number>();
    for (const match of matches) {
      for (const pos of match.positions) {
        indices.add(positionToIndex(pos));
      }
    }

    if (indices.size === 0) {
      return Promise.resolve();
    }

    const sprites: Phaser.GameObjects.Image[] = [];
    for (const idx of indices) {
      const sprite = this.tileSprites[idx];
      if (sprite) {
        sprites.push(sprite);
        this.tileSprites[idx] = null;
      }
    }

    if (sprites.length === 0) {
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      let completed = 0;
      const total = sprites.length;
      const onComplete = (): void => {
        completed++;
        if (completed >= total) {
          resolve();
        }
      };

      for (const sprite of sprites) {
        this.scene.tweens.add({
          targets: sprite,
          scaleX: 0,
          scaleY: 0,
          alpha: 0,
          duration: REMOVE_DURATION,
          ease: 'Back.easeIn',
          onComplete: () => {
            sprite.destroy();
            onComplete();
          },
        });
      }
    });
  }

  /**
   * Animate gravity — move existing sprites down to fill gaps,
   * then create new sprites dropping in from above for refilled tiles.
   * Takes the final grid state to know where tiles should end up.
   */
  animateGravityAndRefill(finalGrid: ReadonlyArray<TileType | null>): Promise<void> {
    const promises: Promise<void>[] = [];

    // Step 1: figure out where existing sprites need to drop
    // Build a map of current sprite positions by scanning columns bottom-up
    for (let col = 0; col < BOARD_COLS; col++) {
      // Collect existing sprites in this column (from top to bottom)
      const existingSprites: Phaser.GameObjects.Image[] = [];
      for (let row = 0; row < BOARD_ROWS; row++) {
        const idx = row * BOARD_COLS + col;
        const sprite = this.tileSprites[idx];
        if (sprite) {
          existingSprites.push(sprite);
          this.tileSprites[idx] = null;
        }
      }

      // Count how many filled cells this column should have in final grid
      const finalTiles: Array<{ row: number; type: TileType }> = [];
      for (let row = 0; row < BOARD_ROWS; row++) {
        const idx = row * BOARD_COLS + col;
        const t = finalGrid[idx];
        if (t !== null && t !== undefined) {
          finalTiles.push({ row, type: t });
        }
      }

      // Number of new tiles to drop in from above
      const newCount = finalTiles.length - existingSprites.length;

      // Place existing sprites at the BOTTOM positions of the final column
      for (let i = 0; i < existingSprites.length; i++) {
        const targetRow = finalTiles[newCount + i].row;
        const targetIdx = targetRow * BOARD_COLS + col;
        const { x, y } = this.cellCenter(targetRow, col);
        const sprite = existingSprites[i];

        this.tileSprites[targetIdx] = sprite;

        // Animate drop if position changed
        if (sprite.y !== y || sprite.x !== x) {
          promises.push(
            new Promise((resolve) => {
              this.scene.tweens.add({
                targets: sprite,
                x,
                y,
                duration: DROP_DURATION,
                ease: 'Bounce.easeOut',
                onComplete: () => resolve(),
              });
            }),
          );
        }
      }

      // Create new sprites for refilled positions (drop in from above)
      for (let i = 0; i < newCount; i++) {
        const targetRow = finalTiles[i].row;
        const targetIdx = targetRow * BOARD_COLS + col;
        const tileType = finalTiles[i].type;
        const { x, y } = this.cellCenter(targetRow, col);
        const startY = this.boardY - this.cellSize * (newCount - i);

        const sprite = this.createTileSprite(targetIdx, tileType);
        sprite.setPosition(x, startY);
        sprite.setAlpha(0);
        this.tileSprites[targetIdx] = sprite;

        promises.push(
          new Promise((resolve) => {
            this.scene.tweens.add({
              targets: sprite,
              y,
              alpha: 1,
              duration: REFILL_DURATION,
              delay: i * 40,
              ease: 'Bounce.easeOut',
              onComplete: () => resolve(),
            });
          }),
        );
      }
    }

    if (promises.length === 0) {
      return Promise.resolve();
    }
    return Promise.all(promises).then(() => undefined);
  }

  /** Show a brief shuffle overlay. */
  async showShuffleOverlay(): Promise<void> {
    const { width } = this.scene.scale;
    const cy = this.boardY + (this.cellSize * BOARD_ROWS) / 2;

    const overlay = this.scene.add
      .image(width / 2, cy, AssetKey.OVERLAY_SHUFFLE)
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(10);

    await new Promise<void>((resolve) => {
      this.scene.tweens.add({
        targets: overlay,
        alpha: 1,
        duration: 200,
        yoyo: true,
        hold: 600,
        onComplete: () => {
          overlay.destroy();
          resolve();
        },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  getCellSize(): number {
    return this.cellSize;
  }

  getBoardTop(): number {
    return this.boardY;
  }

  private createTileSprite(index: number, tileType: TileType): Phaser.GameObjects.Image {
    const pos = indexToPosition(index);
    const { x, y } = this.cellCenter(pos.row, pos.col);
    const assetKey = TILE_TYPE_TO_ASSET[tileType];
    const pieceSize = this.cellSize * 0.8;

    const sprite = this.scene.add
      .image(x, y, assetKey)
      .setDisplaySize(pieceSize, pieceSize)
      .setInteractive({ useHandCursor: true })
      .setDepth(1);

    sprite.on('pointerdown', () => {
      if (this.inputEnabled) {
        this.onTileSelected?.(index);
      }
    });

    return sprite;
  }

  private cellCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: this.boardX + col * this.cellSize + this.cellSize / 2,
      y: this.boardY + row * this.cellSize + this.cellSize / 2,
    };
  }
}
