import fp from 'fastify-plugin';
import fastifyJwt from '@fastify/jwt';
import type { FastifyPluginAsync, FastifyRequest, FastifyReply } from 'fastify';
import { config } from '../config/env.js';
import type { JwtPayload } from '../types/fastify.js';

const jwtPlugin: FastifyPluginAsync = async (fastify) => {
  await fastify.register(fastifyJwt, {
    secret: config.jwt.secret,
    sign: {
      expiresIn: config.jwt.expiresIn,
    },
  });

  // Decorate with auth guard — use in protected routes via fastify.authenticate
  fastify.decorate(
    'authenticate',
    async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      try {
        await request.jwtVerify();
        const payload = request.user as JwtPayload;
        request.userId = payload.sub;
        request.jwtPayload = payload;
      } catch {
        await reply.status(401).send({
          code: 'UNAUTHORIZED',
          message: 'Authentication required',
        });
      }
    },
  );
};

export default fp(jwtPlugin, {
  name: 'jwt',
});
