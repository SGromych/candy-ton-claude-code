import type { BoardPosition } from './Board';
import type { TileType } from './Tile';

export interface Match {
  readonly type: TileType;
  readonly positions: ReadonlyArray<BoardPosition>;
}
