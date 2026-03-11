import type { PrismaClient } from '@prisma/client';
import type { Redis } from 'ioredis';
import type { FastifyReply } from 'fastify';

/**
 * Shape of the JWT payload signed during authentication.
 * - `sub`       — internal User DB id (UUID string)
 * - `sessionId` — AuthSession DB id
 * - `jti`       — unique token id matching AuthSession.tokenId
 */
export interface JwtPayload {
  sub: string;
  sessionId: string;
  jti: string;
}

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
    redis: Redis;
    /** JWT auth guard — use as onRequest hook in protected routes */
    authenticate(request: FastifyRequest, reply: FastifyReply): Promise<void>;
  }

  interface FastifyRequest {
    /**
     * Populated by jwt.plugin.ts after a successful jwtVerify().
     * Contains the internal User DB id extracted from the JWT `sub` claim.
     */
    userId?: string;
    /**
     * Full decoded JWT payload — available after jwtVerify().
     */
    jwtPayload?: JwtPayload;
  }
}
