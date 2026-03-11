// Scoring rules for 90s Match.
// Points = tiles removed × POINTS_PER_TILE × cascadeLevel.

export const POINTS_PER_TILE = 10;

/** Calculate score for a single cascade step. */
export function scoreForStep(tilesRemoved: number, cascadeLevel: number): number {
  return tilesRemoved * POINTS_PER_TILE * cascadeLevel;
}
