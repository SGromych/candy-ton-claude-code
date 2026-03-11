# Skill: game-core-change-check

Verify that changes to `packages/game-core` maintain purity and correctness.

## Steps

1. Check all imports in changed files — no Phaser, no @tma.js, no HTTP, no DB
2. Verify determinism: any function using randomness must accept a seed
3. Run unit tests: `pnpm --filter game-core test`
4. Check that game rules match `game.md`:
   - 8×8 grid
   - 6 tile types
   - 20 moves limit
   - 3000 target score
   - Match = 3+ same tiles in a line (H or V)
   - Invalid swap → rollback
   - Cascade auto-resolution
   - Reshuffle when no moves
5. Verify `GameEngine` public API has not broken existing callers in `apps/web`
6. Check test coverage includes: valid move, invalid move, cascade, reshuffle, win, lose

## Output
Report: ✅ pass or ❌ issues found with file:line references.
