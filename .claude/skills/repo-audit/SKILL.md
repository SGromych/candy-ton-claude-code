# Skill: repo-audit

Audit the repository for architectural violations and code quality issues.

## Steps

1. **Layer violations** — scan for forbidden imports:
   - `packages/game-core` importing phaser / @tma.js / axios / fastify
   - `apps/web/src/game/scenes/` importing directly from @tma.js/sdk
   - `apps/bot/` importing from prisma or game-core
2. **Type safety** — find `any` usages without justification comment
3. **Env leaks** — check no secrets in committed files (`.env`, `BOT_TOKEN`, `JWT_SECRET` in source)
4. **Missing Zod schemas** — API routes without input validation
5. **God files** — files over 300 lines in scenes or modules
6. **Test coverage gaps** — game-core services without test files
7. **README gaps** — apps or packages missing README.md
8. **Naming consistency** — camelCase TS, kebab-case files

## Output
Structured report per category with file:line references and suggested fixes.
