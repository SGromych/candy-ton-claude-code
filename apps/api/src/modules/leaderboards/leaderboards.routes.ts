import type { FastifyPluginAsync } from 'fastify';
import {
  leaderboardResponseSchema,
  leaderboardQuerySchema,
} from './leaderboards.schema.js';
import {
  handleGlobalLeaderboard,
  handleWeeklyLeaderboard,
  type LeaderboardQuery,
} from './leaderboards.controller.js';

const leaderboardsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', fastify.authenticate);

  // GET /v1/leaderboard/global
  fastify.get<{ Querystring: LeaderboardQuery }>(
    '/global',
    {
      schema: {
        tags: ['leaderboard'],
        summary: 'Global all-time leaderboard',
        security: [{ bearerAuth: [] }],
        querystring: leaderboardQuerySchema,
        response: {
          200: leaderboardResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await handleGlobalLeaderboard(fastify, request, reply);
    },
  );

  // GET /v1/leaderboard/weekly
  fastify.get<{ Querystring: LeaderboardQuery }>(
    '/weekly',
    {
      schema: {
        tags: ['leaderboard'],
        summary: 'Weekly leaderboard',
        security: [{ bearerAuth: [] }],
        querystring: leaderboardQuerySchema,
        response: {
          200: leaderboardResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await handleWeeklyLeaderboard(fastify, request, reply);
    },
  );

  // GET /v1/leaderboard/friends — stub, extensible in post-MVP
  fastify.get(
    '/friends',
    {
      schema: {
        tags: ['leaderboard'],
        summary: 'Friends leaderboard (stub)',
        security: [{ bearerAuth: [] }],
        response: {
          200: leaderboardResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      return reply.status(200).send({
        period: 'friends',
        entries: [],
        me: null,
      });
    },
  );
};

export default leaderboardsRoutes;
