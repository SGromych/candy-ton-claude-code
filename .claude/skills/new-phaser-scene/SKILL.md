# Skill: new-phaser-scene

Create a new Phaser scene in `apps/web/src/game/scenes/<SceneName>.ts`.

## Steps

1. Create `apps/web/src/game/scenes/<SceneName>.ts`
2. Extend `Phaser.Scene` with a unique `key` constant
3. Implement lifecycle methods as needed: `init`, `preload`, `create`, `update`
4. Register the scene in `apps/web/src/app/config/gameConfig.ts`
5. Add scene transition methods (go to next / back)
6. If scene has UI elements, extract to `apps/web/src/game/ui/`
7. If scene uses game logic, import from `packages/game-core` only

## Rules
- Scene key must be a named constant (not inline string)
- No Telegram SDK calls in scenes — use facade from `apps/web/src/telegram/`
- No direct API calls in scenes — go through service layer
- No game rules in scenes — use GameEngine from game-core
- Lock input during animations (use a boolean flag or state machine)
- Keep scene file focused; extract systems to `game/systems/`
