import Phaser from 'phaser';
import { AssetKey } from '../config/assetManifest';
import { SCENE_MAIN_MENU } from './MainMenu';
import { SCENE_GAME } from './Game';
import { track } from '../../services/telemetry/telemetryClient';

export const SCENE_RESULT = 'Result';

export interface ResultSceneData {
  won: boolean;
  finalScore: number;
  bestScoreUpdated?: boolean;
  bestScore?: number;
}

/**
 * Result scene — shows win/lose overlay with final score and play-again option.
 */
export class Result extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_RESULT });
  }

  create(data: ResultSceneData): void {
    const { width, height } = this.scale;
    const cx = width / 2;
    const won = data.won ?? false;
    const finalScore = data.finalScore ?? 0;

    // Background
    this.add
      .image(cx, height / 2, AssetKey.BG_MAIN)
      .setDisplaySize(width, height);

    // Dark overlay
    this.add
      .rectangle(cx, height / 2, width, height, 0x000000, 0.5);

    // Win/Lose banner image
    const bannerKey = won ? AssetKey.OVERLAY_WIN : AssetKey.OVERLAY_LOSE;
    this.add
      .image(cx, height * 0.3, bannerKey)
      .setOrigin(0.5);

    // Result label
    const resultText = won ? 'YOU WIN!' : 'GAME OVER';
    const resultColor = won ? '#ffdd57' : '#ff5555';
    this.add
      .text(cx, height * 0.48, resultText, {
        fontFamily: 'monospace',
        fontSize: '36px',
        color: resultColor,
        stroke: '#000000',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Score
    this.add
      .text(cx, height * 0.55, `Score: ${finalScore}`, {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#e0d7ff',
      })
      .setOrigin(0.5);

    // Best score notification
    if (data.bestScoreUpdated && data.bestScore !== undefined) {
      this.add
        .text(cx, height * 0.60, `NEW BEST: ${data.bestScore}!`, {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: '#57ff8f',
          stroke: '#000000',
          strokeThickness: 2,
        })
        .setOrigin(0.5);
    }

    // Play Again button (image)
    const playAgainBtn = this.add
      .image(cx, height * 0.68, AssetKey.BTN_PLAY_AGAIN)
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    playAgainBtn.on('pointerdown', () => {
      track('restart_clicked');
      this.scene.start(SCENE_GAME);
    });

    // Back to menu (text link)
    const menuLink = this.add
      .text(cx, height * 0.78, '[ MENU ]', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#9b8ecf',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    menuLink.on('pointerover', () => menuLink.setColor('#e0d7ff'));
    menuLink.on('pointerout', () => menuLink.setColor('#9b8ecf'));
    menuLink.on('pointerdown', () => {
      this.scene.start(SCENE_MAIN_MENU);
    });
  }
}
