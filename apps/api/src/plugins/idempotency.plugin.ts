// Idempotency plugin — prevents duplicate processing of POST requests.
// Client sends `Idempotency-Key` header; server stores response in Redis.

import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';

/** TTL for stored idempotency responses (24 hours). */
const IDEMPOTENCY_TTL_SECONDS = 86400;

/** Redis key prefix for idempotency. */
function idempotencyKey(key: string): string {
  return `idem:${key}`;
}

interface StoredResponse {
  statusCode: number;
  body: unknown;
}

const idempotencyPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.addHook('onRequest', async (request, reply) => {
    // Only apply to mutating methods
    if (request.method !== 'POST' && request.method !== 'PUT' && request.method !== 'PATCH') {
      return;
    }

    const key = request.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return; // No idempotency key — proceed normally
    }

    const redisKey = idempotencyKey(key);
    const cached = await fastify.redis.get(redisKey);

    if (cached) {
      const stored = JSON.parse(cached) as StoredResponse;
      request.log.info({ idempotencyKey: key }, 'Returning cached idempotent response');
      await reply.status(stored.statusCode).send(stored.body);
    }
  });

  fastify.addHook('onSend', async (request, reply, payload) => {
    if (request.method !== 'POST' && request.method !== 'PUT' && request.method !== 'PATCH') {
      return payload;
    }

    const key = request.headers['idempotency-key'];
    if (!key || typeof key !== 'string') {
      return payload;
    }

    // Only cache successful responses
    const statusCode = reply.statusCode;
    if (statusCode >= 200 && statusCode < 300) {
      const stored: StoredResponse = {
        statusCode,
        body: typeof payload === 'string' ? JSON.parse(payload) : payload,
      };
      await fastify.redis.set(
        idempotencyKey(key),
        JSON.stringify(stored),
        'EX',
        IDEMPOTENCY_TTL_SECONDS,
      );
    }

    return payload;
  });
};

export default fp(idempotencyPlugin, {
  name: 'idempotency',
  dependencies: ['redis'],
});
