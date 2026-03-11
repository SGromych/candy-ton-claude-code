// Asset manifest — single source of truth for all preloaded assets.
// Keys used in Phaser: this.textures.get(AssetKey.XXX)

export const AssetKey = {
  // Backgrounds
  BG_MAIN: 'bg-main',
  BG_BOARD: 'bg-board',

  // Board tiles
  TILE_CELL: 'tile-cell',
  TILE_SELECTED: 'tile-selected',

  // Game pieces (indexed 1-6, matching TileType order)
  PIECE_1: 'piece-cassette',
  PIECE_2: 'piece-floppy',
  PIECE_3: 'piece-gamepad',
  PIECE_4: 'piece-pager',
  PIECE_5: 'piece-rollerblade',
  PIECE_6: 'piece-bubblegum',

  // UI panels & overlays
  HUD_PANEL: 'hud-panel',
  BTN_RESTART: 'btn-restart',
  BTN_PLAY_AGAIN: 'btn-play-again',
  OVERLAY_WIN: 'overlay-win',
  OVERLAY_LOSE: 'overlay-lose',
  OVERLAY_SHUFFLE: 'overlay-shuffle',
} as const;

export type AssetKeyValue = (typeof AssetKey)[keyof typeof AssetKey];

/** Map of TileType → asset key for game pieces. */
import type { TileType } from '@90s-match/game-core';

export const TILE_TYPE_TO_ASSET: Record<TileType, AssetKeyValue> = {
  cassette: AssetKey.PIECE_1,
  floppy: AssetKey.PIECE_2,
  gamepad: AssetKey.PIECE_3,
  pager: AssetKey.PIECE_4,
  rollerblade: AssetKey.PIECE_5,
  bubblegum: AssetKey.PIECE_6,
};

/** Flat list for bulk preloading. */
export const IMAGE_MANIFEST: Array<{ key: AssetKeyValue; path: string }> = [
  { key: AssetKey.BG_MAIN, path: 'assets/fon.png' },
  { key: AssetKey.BG_BOARD, path: 'assets/fon1.png' },
  { key: AssetKey.TILE_CELL, path: 'assets/sm_tile.png' },
  { key: AssetKey.TILE_SELECTED, path: 'assets/sm_tile1.png' },
  { key: AssetKey.PIECE_1, path: 'assets/sfishka1.png' },
  { key: AssetKey.PIECE_2, path: 'assets/sfishka2.png' },
  { key: AssetKey.PIECE_3, path: 'assets/sfishka3.png' },
  { key: AssetKey.PIECE_4, path: 'assets/sfishka4.png' },
  { key: AssetKey.PIECE_5, path: 'assets/sfishka5.png' },
  { key: AssetKey.PIECE_6, path: 'assets/sfishka6.png' },
  { key: AssetKey.HUD_PANEL, path: 'assets/title.png' },
  { key: AssetKey.BTN_RESTART, path: 'assets/restart.png' },
  { key: AssetKey.BTN_PLAY_AGAIN, path: 'assets/play_again.png' },
  { key: AssetKey.OVERLAY_WIN, path: 'assets/you_win.png' },
  { key: AssetKey.OVERLAY_LOSE, path: 'assets/game_over.png' },
  { key: AssetKey.OVERLAY_SHUFFLE, path: 'assets/shuffling.png' },
];
