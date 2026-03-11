import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { LeaderboardService } from './leaderboards.service.js';

export interface LeaderboardQuery {
  limit?: number | string;
  offset?: number | string;
}

function parseQuery(query: LeaderboardQuery): { limit: number; offset: number } {
  const limit = Math.min(Math.max(Number(query.limit) || 50, 1), 100);
  const offset = Math.max(Number(query.offset) || 0, 0);
  return { limit, offset };
}

export async function handleGlobalLeaderboard(
  fastify: FastifyInstance,
  request: FastifyRequest<{ Querystring: LeaderboardQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId!;
  const { limit, offset } = parseQuery(request.query);

  const service = new LeaderboardService(fastify.prisma, fastify.redis);
  const result = await service.getGlobalLeaderboard(userId, limit, offset);

  await reply.status(200).send(result);
}

export async function handleWeeklyLeaderboard(
  fastify: FastifyInstance,
  request: FastifyRequest<{ Querystring: LeaderboardQuery }>,
  reply: FastifyReply,
): Promise<void> {
  const userId = request.userId!;
  const { limit, offset } = parseQuery(request.query);

  const service = new LeaderboardService(fastify.prisma, fastify.redis);
  const result = await service.getWeeklyLeaderboard(userId, limit, offset);

  await reply.status(200).send(result);
}
