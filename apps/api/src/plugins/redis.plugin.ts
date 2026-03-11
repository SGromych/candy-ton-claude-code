import fp from 'fastify-plugin';
import { Redis } from 'ioredis';
import type { FastifyPluginAsync } from 'fastify';
import { config } from '../config/env.js';

const redisPlugin: FastifyPluginAsync = async (fastify) => {
  const redis = new Redis(config.redis.url, {
    maxRetriesPerRequest: 3,
    lazyConnect: true,
    enableReadyCheck: true,
  });

  redis.on('error', (err: Error) => {
    fastify.log.error({ err }, 'Redis error');
  });

  redis.on('connect', () => {
    fastify.log.info('Redis connected');
  });

  redis.on('reconnecting', () => {
    fastify.log.warn('Redis reconnecting...');
  });

  await redis.connect();

  fastify.decorate('redis', redis);

  fastify.addHook('onClose', async (instance) => {
    await instance.redis.quit();
    instance.log.info('Redis disconnected');
  });
};

export default fp(redisPlugin, {
  name: 'redis',
});
