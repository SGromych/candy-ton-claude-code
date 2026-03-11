import type { FastifyPluginAsync } from 'fastify';
import {
  authTelegramBodySchema,
  authTelegramResponseSchema,
} from './auth.schema.js';
import type { AuthTelegramBody } from './auth.schema.js';
import { handleAuthTelegram } from './auth.controller.js';

const authRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /v1/auth/telegram
  // Validates Telegram init data on backend, upserts user, creates AuthSession, returns JWT.
  fastify.post<{ Body: AuthTelegramBody }>(
    '/telegram',
    {
      config: { rateLimit: { max: 20, timeWindow: '1 minute' } },
      schema: {
        tags: ['auth'],
        summary: 'Authenticate via Telegram Mini App init data',
        body: authTelegramBodySchema,
        response: {
          200: authTelegramResponseSchema,
          401: {
            type: 'object',
            properties: {
              error: { type: 'string' },
              message: { type: 'string' },
            },
          },
        },
      },
    },
    async (request, reply) => {
      await handleAuthTelegram(fastify, request, reply);
    },
  );
};

export default authRoutes;
