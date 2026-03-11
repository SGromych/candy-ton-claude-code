import type { FastifyPluginAsync } from 'fastify';
import {
  createGameSessionBodySchema,
  createGameSessionResponseSchema,
  finishGameSessionBodySchema,
  finishGameSessionResponseSchema,
  getGameSessionParamsSchema,
} from './game-sessions.schema.js';
import { handleCreateSession, handleFinishSession } from './game-sessions.controller.js';

interface CreateGameSessionBody {
  mode: 'classic';
}

interface FinishGameSessionParams {
  id: string;
}

interface FinishGameSessionBody {
  finalScore: number;
  movesUsed: number;
  win: boolean;
  durationMs: number;
  moveTrace: Array<{ from: [number, number]; to: [number, number]; t: number }>;
  clientMeta: { appVersion: string; viewport?: string };
}

interface GetGameSessionParams {
  id: string;
}

const gameSessionsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', fastify.authenticate);

  // POST /v1/game-sessions
  fastify.post<{ Body: CreateGameSessionBody }>(
    '/',
    {
      schema: {
        tags: ['game-sessions'],
        summary: 'Start a new game session',
        security: [{ bearerAuth: [] }],
        body: createGameSessionBodySchema,
        response: {
          201: createGameSessionResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await handleCreateSession(fastify, request, reply);
    },
  );

  // POST /v1/game-sessions/:id/finish
  fastify.post<{ Params: FinishGameSessionParams; Body: FinishGameSessionBody }>(
    '/:id/finish',
    {
      schema: {
        tags: ['game-sessions'],
        summary: 'Submit game result',
        security: [{ bearerAuth: [] }],
        params: getGameSessionParamsSchema,
        body: finishGameSessionBodySchema,
        response: {
          200: finishGameSessionResponseSchema,
        },
      },
    },
    async (request, reply) => {
      await handleFinishSession(fastify, request, reply);
    },
  );

  // GET /v1/game-sessions/:id
  fastify.get<{ Params: GetGameSessionParams }>(
    '/:id',
    {
      schema: {
        tags: ['game-sessions'],
        summary: 'Get game session state',
        security: [{ bearerAuth: [] }],
        params: getGameSessionParamsSchema,
      },
    },
    async (_request, reply) => {
      // Deferred to later phase
      return reply.status(501).send({
        code: 'NOT_IMPLEMENTED',
        message: 'Get session not yet implemented',
      });
    },
  );
};

export default gameSessionsRoutes;
