import Phaser from 'phaser';
import { AssetKey } from '../config/assetManifest';
import { gameStore } from '../../store/gameStore';
import { SCENE_GAME } from './Game';
import { SCENE_LEADERBOARD } from './Leaderboard';

export const SCENE_MAIN_MENU = 'MainMenu';

const TITLE_COLOR = '#e0d7ff';
const PLAY_COLOR = '#ffdd57';
const PLAY_HOVER_COLOR = '#ffc107';

export class MainMenu extends Phaser.Scene {
  private playLabel: Phaser.GameObjects.Text | null = null;

  constructor() {
    super({ key: SCENE_MAIN_MENU });
  }

  create(): void {
    const { width, height } = this.scale;
    const cx = width / 2;

    // Background
    this.add
      .image(cx, height / 2, AssetKey.BG_MAIN)
      .setDisplaySize(width, height);

    // Title
    this.add
      .text(cx, height * 0.3, '90s Match', {
        fontFamily: 'monospace',
        fontSize: '48px',
        color: TITLE_COLOR,
        stroke: '#6c4bff',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    // Subtitle
    this.add
      .text(cx, height * 0.38, 'match-3 for the 90s soul', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#9b8ecf',
      })
      .setOrigin(0.5);

    // Player greeting
    const user = gameStore.user;
    if (user !== null) {
      const greeting = gameStore.isDevMode
        ? 'dev mode'
        : `Hi, ${user.firstName}!`;
      this.add
        .text(cx, height * 0.47, greeting, {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: '#7ec8e3',
        })
        .setOrigin(0.5);

      if (user.bestScore > 0) {
        this.add
          .text(cx, height * 0.52, `Best: ${user.bestScore}`, {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#999999',
          })
          .setOrigin(0.5);
      }
    }

    // PLAY button
    this.playLabel = this.add
      .text(cx, height * 0.62, '[ PLAY ]', {
        fontFamily: 'monospace',
        fontSize: '32px',
        color: PLAY_COLOR,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    this.playLabel.on('pointerover', () => {
      this.playLabel?.setColor(PLAY_HOVER_COLOR);
    });

    this.playLabel.on('pointerout', () => {
      this.playLabel?.setColor(PLAY_COLOR);
    });

    this.playLabel.on('pointerdown', () => {
      this.scene.start(SCENE_GAME);
    });

    // LEADERBOARD link
    const lbLink = this.add
      .text(cx, height * 0.72, '[ LEADERBOARD ]', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#9b8ecf',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    lbLink.on('pointerover', () => lbLink.setColor(TITLE_COLOR));
    lbLink.on('pointerout', () => lbLink.setColor('#9b8ecf'));
    lbLink.on('pointerdown', () => {
      this.scene.start(SCENE_LEADERBOARD);
    });
  }
}
