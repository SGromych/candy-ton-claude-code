import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { config } from '../../config/env.js';
import { AuthService, TelegramAuthError } from './auth.service.js';
import type { AuthTelegramBody } from './auth.schema.js';

/**
 * Handles POST /v1/auth/telegram.
 *
 * Extracts bot token from server config, validates Telegram initData,
 * upserts the user, creates an AuthSession, and returns a signed JWT.
 */
export async function handleAuthTelegram(
  fastify: FastifyInstance,
  request: FastifyRequest<{ Body: AuthTelegramBody }>,
  reply: FastifyReply,
): Promise<void> {
  const botToken = config.telegram.botToken;

  const authService = new AuthService(fastify.prisma, (payload: object) =>
    fastify.jwt.sign(payload),
  );

  try {
    const result = await authService.authenticateTelegram(request.body, botToken);
    await reply.status(200).send(result);
  } catch (err) {
    if (err instanceof TelegramAuthError) {
      await reply.status(401).send({
        error: err.code,
        message: err.message,
      });
      return;
    }
    throw err;
  }
}
