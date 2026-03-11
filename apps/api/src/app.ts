import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import { config } from './config/env.js';

// Plugins
import prismaPlugin from './plugins/prisma.plugin.js';
import redisPlugin from './plugins/redis.plugin.js';
import jwtPlugin from './plugins/jwt.plugin.js';
import corsPlugin from './plugins/cors.plugin.js';
import helmetPlugin from './plugins/helmet.plugin.js';
import swaggerPlugin from './plugins/swagger.plugin.js';
import errorHandlerPlugin from './plugins/error-handler.plugin.js';
import rateLimitPlugin from './plugins/rate-limit.plugin.js';
import bullmqPlugin from './plugins/bullmq.plugin.js';
import idempotencyPlugin from './plugins/idempotency.plugin.js';

// Routes
import healthRoutes from './modules/health/health.routes.js';
import authRoutes from './modules/auth/auth.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import gameSessionsRoutes from './modules/game-sessions/game-sessions.routes.js';
import leaderboardsRoutes from './modules/leaderboards/leaderboards.routes.js';
import telemetryRoutes from './modules/telemetry/telemetry.routes.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: {
      level: config.logLevel,
      ...(config.nodeEnv === 'development' && {
        transport: {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'HH:MM:ss',
            ignore: 'pid,hostname',
          },
        },
      }),
    },
    ajv: {
      customOptions: {
        strict: false,
        coerceTypes: false,
        removeAdditional: true,
      },
    },
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Security and utilities (no business dependencies, registered first)
  // ──────────────────────────────────────────────────────────────────────────
  await app.register(helmetPlugin);
  await app.register(corsPlugin);
  await app.register(rateLimitPlugin);
  await app.register(errorHandlerPlugin);

  // ──────────────────────────────────────────────────────────────────────────
  // OpenAPI docs (must come before routes)
  // ──────────────────────────────────────────────────────────────────────────
  if (config.nodeEnv !== 'test') {
    await app.register(swaggerPlugin);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // Infrastructure plugins (order matters: DB before JWT so auth can query DB)
  // ──────────────────────────────────────────────────────────────────────────
  await app.register(prismaPlugin);
  await app.register(redisPlugin);
  await app.register(jwtPlugin);
  await app.register(idempotencyPlugin);

  // ──────────────────────────────────────────────────────────────────────────
  // Background jobs (depends on prisma + redis)
  // ──────────────────────────────────────────────────────────────────────────
  if (config.nodeEnv !== 'test') {
    await app.register(bullmqPlugin);
  }

  // ──────────────────────────────────────────────────────────────────────────
  // Routes
  // ──────────────────────────────────────────────────────────────────────────
  await app.register(healthRoutes, { prefix: '/health' });
  await app.register(authRoutes, { prefix: '/v1/auth' });
  await app.register(usersRoutes, { prefix: '/v1' });
  await app.register(gameSessionsRoutes, { prefix: '/v1/game-sessions' });
  await app.register(leaderboardsRoutes, { prefix: '/v1/leaderboard' });
  await app.register(telemetryRoutes, { prefix: '/v1/telemetry' });

  return app;
}
