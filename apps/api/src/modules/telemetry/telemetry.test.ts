import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TelemetryService } from './telemetry.service.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function buildMockPrisma() {
  return {
    telemetryEvent: {
      createMany: vi.fn().mockResolvedValue({ count: 3 }),
    },
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('TelemetryService.ingestBatch', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('persists all events in a single createMany call', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    const events = [
      { eventName: 'app_opened', eventTime: '2026-03-11T00:00:00Z' },
      { eventName: 'auth_success', eventTime: '2026-03-11T00:00:01Z' },
      { eventName: 'game_started', eventTime: '2026-03-11T00:00:05Z', gameSessionId: 'sess-1' },
    ];

    const count = await service.ingestBatch('user-1', events, {});

    expect(count).toBe(3);
    expect(prisma.telemetryEvent.createMany).toHaveBeenCalledOnce();
    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data).toHaveLength(3);
  });

  it('sets userId on all events', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    await service.ingestBatch('user-42', [
      { eventName: 'move_valid', eventTime: '2026-03-11T00:00:00Z' },
    ], {});

    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data[0].userId).toBe('user-42');
  });

  it('handles null userId for anonymous events', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    await service.ingestBatch(null, [
      { eventName: 'app_opened', eventTime: '2026-03-11T00:00:00Z' },
    ], {});

    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data[0].userId).toBeNull();
  });

  it('maps gameSessionId correctly', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    await service.ingestBatch('user-1', [
      { eventName: 'move_valid', eventTime: '2026-03-11T00:00:00Z', gameSessionId: 'sess-abc' },
      { eventName: 'app_opened', eventTime: '2026-03-11T00:00:00Z' },
    ], {});

    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data[0].gameSessionId).toBe('sess-abc');
    expect(data[1].gameSessionId).toBeNull();
  });

  it('includes payload when provided', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    await service.ingestBatch('user-1', [
      {
        eventName: 'game_won',
        eventTime: '2026-03-11T00:00:00Z',
        payload: { score: 5000, movesUsed: 18 },
      },
    ], {});

    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data[0].payloadJson).toEqual({ score: 5000, movesUsed: 18 });
  });

  it('converts eventTime strings to Date objects', async () => {
    const prisma = buildMockPrisma();
    const service = new TelemetryService(prisma as never);

    await service.ingestBatch('user-1', [
      { eventName: 'app_opened', eventTime: '2026-03-11T12:30:00Z' },
    ], {});

    const data = prisma.telemetryEvent.createMany.mock.calls[0][0].data;
    expect(data[0].eventTime).toBeInstanceOf(Date);
    expect(data[0].eventTime.toISOString()).toBe('2026-03-11T12:30:00.000Z');
  });
});
