import type { FastifyPluginAsync } from 'fastify';

interface LiveResponse {
  status: 'ok';
}

interface ReadyResponse {
  status: 'ok' | 'degraded';
  checks: {
    database: 'ok' | 'error';
    redis: 'ok' | 'error';
  };
}

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /health/live — liveness probe
  // Returns OK if the process is running. Does not check dependencies.
  fastify.get<{ Reply: LiveResponse }>(
    '/live',
    {
      schema: {
        tags: ['health'],
        summary: 'Liveness check',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['ok'] },
            },
          },
        },
      },
    },
    async () => ({ status: 'ok' }),
  );

  // GET /health/ready — readiness probe
  // Checks that DB and Redis are reachable before reporting ready.
  fastify.get<{ Reply: ReadyResponse }>(
    '/ready',
    {
      schema: {
        tags: ['health'],
        summary: 'Readiness check',
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              checks: {
                type: 'object',
                properties: {
                  database: { type: 'string' },
                  redis: { type: 'string' },
                },
              },
            },
          },
        },
      },
    },
    async (_request, reply) => {
      const checks: ReadyResponse['checks'] = {
        database: 'ok',
        redis: 'ok',
      };

      // Database ping
      try {
        await fastify.prisma.$queryRaw`SELECT 1`;
      } catch {
        checks.database = 'error';
      }

      // Redis ping
      try {
        await fastify.redis.ping();
      } catch {
        checks.redis = 'error';
      }

      const allOk = checks.database === 'ok' && checks.redis === 'ok';
      const statusCode = allOk ? 200 : 503;

      return reply.status(statusCode).send({
        status: allOk ? 'ok' : 'degraded',
        checks,
      });
    },
  );
};

export default healthRoutes;
