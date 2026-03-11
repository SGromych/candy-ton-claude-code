import type { User as PrismaUser } from '@prisma/client';

/**
 * User — domain entity type.
 * Re-exports Prisma model and adds domain-specific derived types.
 */
export type User = PrismaUser;

/** Safe public projection of User — strips internal fields */
export type PublicUser = Pick<
  User,
  | 'id'
  | 'telegramUserId'
  | 'username'
  | 'firstName'
  | 'lastName'
  | 'avatarUrl'
  | 'bestScore'
  | 'totalGames'
  | 'totalWins'
  | 'createdAt'
>;

/** Minimal player profile for API responses */
export type PlayerProfile = Pick<
  User,
  | 'id'
  | 'telegramUserId'
  | 'username'
  | 'firstName'
  | 'bestScore'
  | 'totalGames'
>;

/** Fields required to create a new user from Telegram auth */
export interface CreateUserInput {
  telegramUserId: string;
  username: string | null;
  firstName: string;
  lastName: string | null;
  languageCode: string | null;
  avatarUrl: string | null;
}
