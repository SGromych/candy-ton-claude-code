import fp from 'fastify-plugin';
import fastifyHelmet from '@fastify/helmet';
import type { FastifyPluginAsync } from 'fastify';

const helmetPlugin: FastifyPluginAsync = async (fastify) => {
  // In dev mode disable CSP to allow Swagger UI to load its own assets.
  // In production use default secure policy.
  const isDev = process.env['NODE_ENV'] !== 'production';

  await fastify.register(
    fastifyHelmet,
    isDev ? { contentSecurityPolicy: false } : {},
  );
};

export default fp(helmetPlugin, {
  name: 'helmet',
});
