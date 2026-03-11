import fp from 'fastify-plugin';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import type { FastifyPluginAsync } from 'fastify';

const swaggerPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(fastifySwagger, {
    openapi: {
      openapi: '3.0.3',
      info: {
        title: '90s Match API',
        description: 'Backend API for 90s Match Telegram Mini App',
        version: '1.0.0',
      },
      servers: [
        {
          url: 'http://localhost:4000',
          description: 'Local development',
        },
      ],
      components: {
        securitySchemes: {
          bearerAuth: {
            type: 'http',
            scheme: 'bearer',
            bearerFormat: 'JWT',
          },
        },
      },
      tags: [
        { name: 'health', description: 'Health checks' },
        { name: 'auth', description: 'Telegram authentication' },
        { name: 'users', description: 'Player profile and stats' },
        { name: 'game-sessions', description: 'Game session lifecycle' },
        { name: 'leaderboard', description: 'Global and weekly leaderboards' },
        { name: 'telemetry', description: 'Analytics event ingestion' },
      ],
    },
  });

  await fastify.register(fastifySwaggerUi, {
    routePrefix: '/docs',
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });
};

export default fp(swaggerPlugin, {
  name: 'swagger',
});
