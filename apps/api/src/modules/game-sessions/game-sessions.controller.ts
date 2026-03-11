import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { GameSessionService, GameSessionError } from './game-sessions.service.js';
import type { ScoreSubmissionPayload } from '../../domain/entities/score-submission.entity.js';

interface CreateBody {
  mode: 'classic';
}

interface FinishParams {
  id: string;
}

interface FinishBody {
  finalScore: number;
  movesUsed: number;
  win: boolean;
  durationMs: number;
  moveTrace: Array<{ from: [number, number]; to: [number, number]; t: number }>;
  clientMeta: { appVersion: string; viewport?: string };
}

export async function handleCreateSession(
  fastify: FastifyInstance,
  request: FastifyRequest<{ Body: CreateBody }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId!;
  const service = new GameSessionService(fastify.prisma, fastify.redis);

  const result = await service.createSession(userId);
  await reply.status(201).send(result);
}

export async function handleFinishSession(
  fastify: FastifyInstance,
  request: FastifyRequest<{ Params: FinishParams; Body: FinishBody }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId!;
  const { id: sessionId } = request.params;
  const body = request.body;

  const payload: ScoreSubmissionPayload = {
    finalScore: body.finalScore,
    movesUsed: body.movesUsed,
    win: body.win,
    durationMs: body.durationMs,
    moveTrace: body.moveTrace,
    clientMeta: body.clientMeta,
  };

  const service = new GameSessionService(fastify.prisma, fastify.redis);

  try {
    const result = await service.finishSession(sessionId, userId, payload);
    await reply.status(200).send(result);
  } catch (err) {
    if (err instanceof GameSessionError) {
      await reply.status(err.statusCode).send({
        code: err.code,
        message: err.message,
      });
      return;
    }
    throw err;
  }
}
