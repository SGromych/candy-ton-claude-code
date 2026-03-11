import Phaser from 'phaser';
import { Boot } from '../scenes/Boot';
import { Preload } from '../scenes/Preload';
import { MainMenu } from '../scenes/MainMenu';
import { Game } from '../scenes/Game';
import { Result } from '../scenes/Result';
import { Leaderboard } from '../scenes/Leaderboard';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: 390,
  height: 844,
  backgroundColor: '#1a1a2e',
  scene: [Boot, Preload, MainMenu, Game, Result, Leaderboard],
  parent: 'game',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};
