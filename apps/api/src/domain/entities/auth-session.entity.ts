import type { AuthSession as PrismaAuthSession } from '@prisma/client';

export type AuthSession = PrismaAuthSession;

/** Status of an auth session derived from its fields */
export type AuthSessionStatus = 'active' | 'expired' | 'revoked';

export function getAuthSessionStatus(session: AuthSession): AuthSessionStatus {
  if (session.revokedAt !== null) {
    return 'revoked';
  }
  if (session.expiresAt < new Date()) {
    return 'expired';
  }
  return 'active';
}

export interface CreateAuthSessionInput {
  userId: string;
  tokenId: string;
  expiresAt: Date;
  platform: string | null;
  appVersion: string | null;
  deviceInfo: string | null;
}
