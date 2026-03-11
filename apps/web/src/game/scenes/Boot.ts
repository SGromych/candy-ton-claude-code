import Phaser from 'phaser';
import { SCENE_PRELOAD } from './Preload';

export const SCENE_BOOT = 'Boot';

/**
 * Boot scene — minimal setup before asset loading.
 * Configures any global Phaser settings and immediately transitions to Preload.
 */
export class Boot extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_BOOT });
  }

  create(): void {
    // Disable right-click context menu inside the game canvas
    this.input.mouse?.disableContextMenu();

    this.scene.start(SCENE_PRELOAD);
  }
}
