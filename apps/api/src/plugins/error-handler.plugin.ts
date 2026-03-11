import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyError } from 'fastify';

interface ErrorResponse {
  code: string;
  message: string;
  details?: unknown;
}

const errorHandlerPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.setErrorHandler(async (error: FastifyError, request, reply) => {
    const statusCode = error.statusCode ?? 500;

    if (statusCode >= 500) {
      request.log.error(
        { err: error, url: request.url, method: request.method },
        'Unhandled server error',
      );
    }

    const response: ErrorResponse = {
      code: error.code ?? 'INTERNAL_SERVER_ERROR',
      message:
        statusCode >= 500 && process.env['NODE_ENV'] === 'production'
          ? 'Internal server error'
          : error.message,
    };

    if (error.validation && process.env['NODE_ENV'] !== 'production') {
      response.details = error.validation;
    }

    reply.status(statusCode);
    return response;
  });

  fastify.setNotFoundHandler(async (request, reply) => {
    reply.status(404);
    return {
      code: 'NOT_FOUND',
      message: `Route ${request.method} ${request.url} not found`,
    };
  });
};

export default fp(errorHandlerPlugin, {
  name: 'error-handler',
});
