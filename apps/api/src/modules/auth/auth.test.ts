import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from './auth.service.js';
import { TelegramAuthError } from '../../lib/telegram/validateInitData.js';
import type { InitDataResult } from '../../lib/telegram/validateInitData.js';

// ---------------------------------------------------------------------------
// Mock the validateInitData module so tests never hit real Telegram servers.
// ---------------------------------------------------------------------------
vi.mock('../../lib/telegram/validateInitData.js', async (importOriginal) => {
  // eslint-disable-next-line @typescript-eslint/consistent-type-imports
  const actual = await importOriginal<typeof import('../../lib/telegram/validateInitData.js')>();
  return {
    ...actual,
    validateInitData: vi.fn(),
  };
});

import { validateInitData } from '../../lib/telegram/validateInitData.js';
const mockValidateInitData = vi.mocked(validateInitData);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const FAKE_BOT_TOKEN = 'fake-bot-token';

const FAKE_INIT_DATA_RESULT: InitDataResult = {
  userId: 123456789,
  firstName: 'Alice',
  username: 'alice90s',
  lastName: 'Smith',
  photoUrl: 'https://cdn.example.com/alice.jpg',
  isPremium: true,
  languageCode: 'en',
  authDate: new Date('2026-03-10T00:00:00Z'),
};

const FAKE_USER_DB = {
  id: 'user-uuid-001',
  telegramUserId: '123456789',
  username: 'alice90s',
  firstName: 'Alice',
  lastName: 'Smith',
  avatarUrl: 'https://cdn.example.com/alice.jpg',
  languageCode: 'en',
  isBlocked: false,
  bestScore: 500,
  totalGames: 10,
  totalWins: 5,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-03-10T00:00:00Z'),
  lastSeenAt: new Date('2026-03-10T00:00:00Z'),
};

const FAKE_AUTH_SESSION = {
  id: 'session-uuid-001',
  userId: 'user-uuid-001',
  tokenId: 'token-uuid-001',
  issuedAt: new Date('2026-03-10T00:00:00Z'),
  expiresAt: new Date('2026-03-17T00:00:00Z'),
  revokedAt: null,
  deviceInfo: null,
  platform: 'ios',
  appVersion: '1.0.0',
};

function buildMockPrisma(overrides?: {
  upsertResult?: typeof FAKE_USER_DB;
  createResult?: typeof FAKE_AUTH_SESSION;
}) {
  return {
    user: {
      upsert: vi.fn().mockResolvedValue(overrides?.upsertResult ?? FAKE_USER_DB),
    },
    authSession: {
      create: vi.fn().mockResolvedValue(overrides?.createResult ?? FAKE_AUTH_SESSION),
    },
  };
}

function buildJwtSign() {
  return vi.fn().mockReturnValue('signed-jwt-token');
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('AuthService.authenticateTelegram', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns accessToken and full user profile for valid initData', async () => {
    mockValidateInitData.mockReturnValue(FAKE_INIT_DATA_RESULT);
    const prisma = buildMockPrisma();
    const jwtSign = buildJwtSign();
    const service = new AuthService(prisma as never, jwtSign);

    const result = await service.authenticateTelegram(
      { initDataRaw: 'valid-raw', platform: 'ios', appVersion: '1.0.0' },
      FAKE_BOT_TOKEN,
    );

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.expiresIn).toBe(604800);
    expect(result.user.id).toBe(FAKE_USER_DB.id);
    expect(result.user.telegramUserId).toBe(FAKE_USER_DB.telegramUserId);
    expect(result.user.firstName).toBe('Alice');
    expect(result.user.username).toBe('alice90s');
    expect(result.user.isPremium).toBe(true);
    expect(result.user.bestScore).toBe(500);
    expect(result.user.totalGames).toBe(10);
    expect(result.featureFlags.soundEnabled).toBe(true);
    expect(result.featureFlags.hapticsEnabled).toBe(true);
    expect(result.featureFlags.leaderboardEnabled).toBe(true);
  });

  it('throws TelegramAuthError with SIGNATURE_INVALID for invalid initData', async () => {
    mockValidateInitData.mockImplementation(() => {
      throw new TelegramAuthError(
        'Telegram initData signature is invalid — possible tampering detected.',
        'SIGNATURE_INVALID',
      );
    });
    const prisma = buildMockPrisma();
    const service = new AuthService(prisma as never, buildJwtSign());

    await expect(
      service.authenticateTelegram(
        { initDataRaw: 'tampered', platform: 'web', appVersion: '1.0.0' },
        FAKE_BOT_TOKEN,
      ),
    ).rejects.toMatchObject({ code: 'SIGNATURE_INVALID' });

    expect(prisma.user.upsert).not.toHaveBeenCalled();
  });

  it('throws TelegramAuthError with EXPIRED for expired initData', async () => {
    mockValidateInitData.mockImplementation(() => {
      throw new TelegramAuthError('Telegram initData has expired (older than 24 hours).', 'EXPIRED');
    });
    const prisma = buildMockPrisma();
    const service = new AuthService(prisma as never, buildJwtSign());

    await expect(
      service.authenticateTelegram(
        { initDataRaw: 'old-data', platform: 'android', appVersion: '1.0.0' },
        FAKE_BOT_TOKEN,
      ),
    ).rejects.toMatchObject({ code: 'EXPIRED' });
  });

  it('throws TelegramAuthError with USER_MISSING when initData has no user', async () => {
    mockValidateInitData.mockImplementation(() => {
      throw new TelegramAuthError(
        'Telegram initData does not contain a user object.',
        'USER_MISSING',
      );
    });
    const prisma = buildMockPrisma();
    const service = new AuthService(prisma as never, buildJwtSign());

    await expect(
      service.authenticateTelegram(
        { initDataRaw: 'no-user', platform: 'web', appVersion: '1.0.0' },
        FAKE_BOT_TOKEN,
      ),
    ).rejects.toMatchObject({ code: 'USER_MISSING' });
  });

  it('creates a new user via upsert when the user does not exist yet', async () => {
    mockValidateInitData.mockReturnValue(FAKE_INIT_DATA_RESULT);
    const prisma = buildMockPrisma();
    const service = new AuthService(prisma as never, buildJwtSign());

    await service.authenticateTelegram(
      { initDataRaw: 'valid-raw', platform: 'ios', appVersion: '1.0.0' },
      FAKE_BOT_TOKEN,
    );

    expect(prisma.user.upsert).toHaveBeenCalledOnce();
    const call = prisma.user.upsert.mock.calls[0][0] as {
      where: { telegramUserId: string };
      create: { firstName: string };
    };
    expect(call.where.telegramUserId).toBe('123456789');
    expect(call.create.firstName).toBe('Alice');
  });

  it('updates existing user fields on subsequent auth', async () => {
    const updatedInitData: InitDataResult = {
      ...FAKE_INIT_DATA_RESULT,
      firstName: 'Alicia',
      username: 'alicia_new',
    };
    mockValidateInitData.mockReturnValue(updatedInitData);

    const existingUser = { ...FAKE_USER_DB, firstName: 'Alicia', username: 'alicia_new' };
    const prisma = buildMockPrisma({ upsertResult: existingUser });
    const service = new AuthService(prisma as never, buildJwtSign());

    const result = await service.authenticateTelegram(
      { initDataRaw: 'valid-raw', platform: 'ios', appVersion: '1.0.0' },
      FAKE_BOT_TOKEN,
    );

    expect(prisma.user.upsert).toHaveBeenCalledOnce();
    const call = prisma.user.upsert.mock.calls[0][0] as {
      update: { firstName: string; username: string };
    };
    expect(call.update.firstName).toBe('Alicia');
    expect(call.update.username).toBe('alicia_new');
    expect(result.user.firstName).toBe('Alicia');
  });

  it('creates an AuthSession with correct platform and appVersion', async () => {
    mockValidateInitData.mockReturnValue(FAKE_INIT_DATA_RESULT);
    const prisma = buildMockPrisma();
    const service = new AuthService(prisma as never, buildJwtSign());

    await service.authenticateTelegram(
      { initDataRaw: 'valid-raw', platform: 'android', appVersion: '2.1.0' },
      FAKE_BOT_TOKEN,
    );

    expect(prisma.authSession.create).toHaveBeenCalledOnce();
    const sessionData = prisma.authSession.create.mock.calls[0][0] as {
      data: { userId: string; platform: string; appVersion: string; expiresAt: Date };
    };
    expect(sessionData.data.userId).toBe(FAKE_USER_DB.id);
    expect(sessionData.data.platform).toBe('android');
    expect(sessionData.data.appVersion).toBe('2.1.0');
    expect(sessionData.data.expiresAt).toBeInstanceOf(Date);
  });

  it('signs the JWT with sub set to user.id and sessionId', async () => {
    mockValidateInitData.mockReturnValue(FAKE_INIT_DATA_RESULT);
    const prisma = buildMockPrisma();
    const jwtSign = buildJwtSign();
    const service = new AuthService(prisma as never, jwtSign);

    await service.authenticateTelegram(
      { initDataRaw: 'valid-raw', platform: 'ios', appVersion: '1.0.0' },
      FAKE_BOT_TOKEN,
    );

    expect(jwtSign).toHaveBeenCalledOnce();
    const jwtPayload = jwtSign.mock.calls[0][0] as { sub: string; sessionId: string; jti: string };
    expect(jwtPayload.sub).toBe(FAKE_USER_DB.id);
    expect(jwtPayload.sessionId).toBe(FAKE_AUTH_SESSION.id);
    expect(typeof jwtPayload.jti).toBe('string');
    expect(jwtPayload.jti.length).toBeGreaterThan(0);
  });
});
