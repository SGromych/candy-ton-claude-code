import type { FastifyPluginAsync } from 'fastify';
import { meResponseSchema, playerStatsResponseSchema } from './users.schema.js';

const usersRoutes: FastifyPluginAsync = async (fastify) => {
  // All routes in this module require authentication
  fastify.addHook('onRequest', fastify.authenticate);

  // GET /v1/me
  fastify.get(
    '/me',
    {
      schema: {
        tags: ['users'],
        summary: 'Get current player profile',
        security: [{ bearerAuth: [] }],
        response: {
          200: meResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      // TODO Phase 4+: load user from DB using request.userId
      return reply.status(501).send({
        code: 'NOT_IMPLEMENTED',
        message: 'Users endpoint not yet implemented',
      });
    },
  );

  // GET /v1/me/stats
  fastify.get(
    '/me/stats',
    {
      schema: {
        tags: ['users'],
        summary: 'Get player statistics',
        security: [{ bearerAuth: [] }],
        response: {
          200: playerStatsResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      // TODO Phase 4+: aggregate stats from DB
      return reply.status(501).send({
        code: 'NOT_IMPLEMENTED',
        message: 'Stats endpoint not yet implemented',
      });
    },
  );
};

export default usersRoutes;
