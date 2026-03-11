# Skill: new-api-module

Create a new Fastify API module in `apps/api/src/modules/<name>/`.

## Steps

1. Create directory `apps/api/src/modules/<name>/`
2. Create files:
   - `<name>.routes.ts` — Fastify route registration
   - `<name>.controller.ts` — request handlers
   - `<name>.service.ts` — business logic
   - `<name>.schema.ts` — Zod request/response schemas
   - `<name>.repository.ts` — Prisma DB queries (if needed)
   - `index.ts` — export plugin
3. Register the plugin in `apps/api/src/app.ts`
4. Add OpenAPI tags and descriptions to routes
5. Add integration test in `apps/api/src/modules/<name>/<name>.test.ts`

## Rules
- All endpoints under `/v1/<name>/`
- Validate input with Zod schema
- Return typed response objects
- Use Pino logger (`request.log`)
- Auth-protected routes use `preHandler: [authGuard]`
- No game logic in API modules
