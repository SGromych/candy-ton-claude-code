import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import fastifyRateLimit from '@fastify/rate-limit';

export default fp(async function rateLimitPlugin(fastify: FastifyInstance) {
  await fastify.register(fastifyRateLimit, {
    global: true,
    max: 200,
    timeWindow: '1 minute',
    keyGenerator: (request) => request.ip,
  });
}, { name: 'rate-limit' });
