// Tile types for 90s Match
// 6 tile types based on 90s objects

export const TILE_TYPES = [
  'cassette',
  'floppy',
  'gamepad',
  'pager',
  'rollerblade',
  'bubblegum',
] as const;

export type TileType = (typeof TILE_TYPES)[number];

export const TILE_TYPE_COUNT = TILE_TYPES.length;

export interface Tile {
  readonly type: TileType;
}
