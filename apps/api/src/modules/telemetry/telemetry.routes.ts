import type { FastifyPluginAsync } from 'fastify';
import type { JwtPayload } from '../../types/fastify.js';
import {
  telemetryBatchBodySchema,
  telemetryBatchResponseSchema,
} from './telemetry.schema.js';
import { TelemetryService, type TelemetryEventInput } from './telemetry.service.js';

interface TelemetryBatchBody {
  events: TelemetryEventInput[];
}

const telemetryRoutes: FastifyPluginAsync = async (fastify) => {
  // Telemetry is unauthenticated-tolerant: we accept events even for
  // anonymous sessions to capture pre-auth funnel events.
  // If JWT is present, userId is extracted from it.

  // POST /v1/telemetry/batch
  fastify.post<{ Body: TelemetryBatchBody }>(
    '/batch',
    {
      schema: {
        tags: ['telemetry'],
        summary: 'Ingest a batch of analytics events',
        body: telemetryBatchBodySchema,
        response: {
          200: telemetryBatchResponseSchema,
        },
      },
    },
    async (request, reply) => {
      // Try to extract userId from JWT if present (but don't require it)
      let userId: string | null = null;
      try {
        await request.jwtVerify();
        userId = (request.user as JwtPayload).sub;
      } catch {
        // No valid token — anonymous telemetry
      }

      const service = new TelemetryService(fastify.prisma);
      const accepted = await service.ingestBatch(userId, request.body.events, {});

      return reply.status(200).send({ accepted });
    },
  );
};

export default telemetryRoutes;
