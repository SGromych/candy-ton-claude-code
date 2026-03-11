import {
  validate,
  parse,
  AuthDateInvalidError,
  ExpiredError,
  SignatureInvalidError,
  SignatureMissingError,
} from '@tma.js/init-data-node';

/**
 * Structured error thrown when Telegram initData fails validation.
 */
export class TelegramAuthError extends Error {
  public readonly code:
    | 'SIGNATURE_MISSING'
    | 'SIGNATURE_INVALID'
    | 'AUTH_DATE_INVALID'
    | 'EXPIRED'
    | 'USER_MISSING'
    | 'UNKNOWN';

  constructor(message: string, code: TelegramAuthError['code'], originalCause?: unknown) {
    super(message, { cause: originalCause });
    this.name = 'TelegramAuthError';
    this.code = code;
  }
}

/**
 * Parsed and normalised Telegram user data returned after successful validation.
 */
export interface InitDataResult {
  userId: number;
  firstName: string;
  username?: string;
  lastName?: string;
  photoUrl?: string;
  isPremium?: boolean;
  languageCode?: string;
  authDate: Date;
}

// Minimal typed shape we care about from the parsed result.
interface TmaUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  is_premium?: boolean;
  language_code?: string;
}

interface TmaInitData {
  auth_date: Date;
  user?: TmaUser;
}

/**
 * Validates Telegram Mini App initData server-side and returns typed user info.
 *
 * @param rawInitData - The raw `window.Telegram.WebApp.initData` string forwarded by the client.
 * @param botToken    - The Telegram bot secret token (kept server-side only).
 * @returns           Parsed user fields extracted from validated initData.
 * @throws {TelegramAuthError} When initData is missing, tampered, expired, or contains no user.
 */
export function validateInitData(rawInitData: string, botToken: string): InitDataResult {
  // Step 1 — cryptographic validation (throws on any integrity failure).
  try {
    validate(rawInitData, botToken, { expiresIn: 86400 });
  } catch (err) {
    if (err instanceof SignatureMissingError) {
      throw new TelegramAuthError(
        'Telegram initData is missing the hash signature.',
        'SIGNATURE_MISSING',
        err,
      );
    }
    if (err instanceof SignatureInvalidError) {
      throw new TelegramAuthError(
        'Telegram initData signature is invalid — possible tampering detected.',
        'SIGNATURE_INVALID',
        err,
      );
    }
    if (err instanceof AuthDateInvalidError) {
      throw new TelegramAuthError(
        'Telegram initData auth_date field is missing or not a valid timestamp.',
        'AUTH_DATE_INVALID',
        err,
      );
    }
    if (err instanceof ExpiredError) {
      throw new TelegramAuthError(
        'Telegram initData has expired (older than 24 hours).',
        'EXPIRED',
        err,
      );
    }
    throw new TelegramAuthError(
      'Telegram initData validation failed with an unexpected error.',
      'UNKNOWN',
      err,
    );
  }

  // Step 2 — parse into a typed structure (safe after validation succeeds).
  const parsed = parse(rawInitData) as unknown as TmaInitData;

  const user = parsed.user;
  if (user === undefined) {
    throw new TelegramAuthError(
      'Telegram initData does not contain a user object.',
      'USER_MISSING',
    );
  }

  return {
    userId: user.id,
    firstName: user.first_name,
    ...(user.username !== undefined && { username: user.username }),
    ...(user.last_name !== undefined && { lastName: user.last_name }),
    ...(user.photo_url !== undefined && { photoUrl: user.photo_url }),
    ...(user.is_premium !== undefined && { isPremium: user.is_premium }),
    ...(user.language_code !== undefined && { languageCode: user.language_code }),
    authDate: parsed.auth_date,
  };
}
