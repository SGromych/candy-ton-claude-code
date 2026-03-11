import type Phaser from 'phaser';
import { AssetKey } from '../config/assetManifest';

export interface HUDData {
  score: number;
  targetScore: number;
  movesLeft: number;
}

/**
 * HUD — top panel showing score, target, and remaining moves.
 * Created as a component owned by GameScene, not a separate scene.
 */
export class HUD {
  private scene: Phaser.Scene;
  private scoreText: Phaser.GameObjects.Text | null = null;
  private targetText: Phaser.GameObjects.Text | null = null;
  private movesText: Phaser.GameObjects.Text | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  create(): void {
    const { width } = this.scene.scale;
    const cx = width / 2;
    const panelY = 60;

    // HUD panel background image
    this.scene.add
      .image(cx, panelY, AssetKey.HUD_PANEL)
      .setOrigin(0.5);

    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#e0d7ff',
      align: 'center',
    };

    // Score (left)
    this.scoreText = this.scene.add
      .text(width * 0.15, panelY, 'SCORE\n0', textStyle)
      .setOrigin(0.5);

    // Target (center)
    this.targetText = this.scene.add
      .text(cx, panelY, 'TARGET\n3000', textStyle)
      .setOrigin(0.5);

    // Moves (right)
    this.movesText = this.scene.add
      .text(width * 0.85, panelY, 'MOVES\n20', textStyle)
      .setOrigin(0.5);
  }

  update(data: HUDData): void {
    this.scoreText?.setText(`SCORE\n${data.score}`);
    this.targetText?.setText(`TARGET\n${data.targetScore}`);
    this.movesText?.setText(`MOVES\n${data.movesLeft}`);
  }

  destroy(): void {
    this.scoreText?.destroy();
    this.targetText?.destroy();
    this.movesText?.destroy();
    this.scoreText = null;
    this.targetText = null;
    this.movesText = null;
  }
}
