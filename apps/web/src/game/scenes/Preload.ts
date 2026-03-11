import Phaser from 'phaser';
import { IMAGE_MANIFEST } from '../config/assetManifest';
import { SCENE_MAIN_MENU } from './MainMenu';

export const SCENE_PRELOAD = 'Preload';

/**
 * Preload scene — loads all game assets from the manifest and shows a progress bar.
 */
export class Preload extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_PRELOAD });
  }

  preload(): void {
    this.createProgressBar();
    this.loadAssets();
  }

  create(): void {
    this.scene.start(SCENE_MAIN_MENU);
  }

  private createProgressBar(): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const cy = height / 2;

    const barWidth = width * 0.6;
    const barHeight = 18;

    // Background bar
    const bgBar = this.add.graphics();
    bgBar.fillStyle(0x222244, 1);
    bgBar.fillRoundedRect(cx - barWidth / 2, cy - barHeight / 2, barWidth, barHeight, 4);

    // Fill bar
    const fillBar = this.add.graphics();

    // Loading label
    const label = this.add
      .text(cx, cy - 30, 'LOADING...', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#e0d7ff',
      })
      .setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      fillBar.clear();
      fillBar.fillStyle(0x6c4bff, 1);
      fillBar.fillRoundedRect(
        cx - barWidth / 2 + 2,
        cy - barHeight / 2 + 2,
        (barWidth - 4) * value,
        barHeight - 4,
        3,
      );
    });

    this.load.on('complete', () => {
      bgBar.destroy();
      fillBar.destroy();
      label.destroy();
    });
  }

  private loadAssets(): void {
    for (const entry of IMAGE_MANIFEST) {
      this.load.image(entry.key, entry.path);
    }
  }
}
