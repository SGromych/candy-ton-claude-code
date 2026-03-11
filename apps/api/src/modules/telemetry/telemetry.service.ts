import type { PrismaClient } from '@prisma/client';

export interface TelemetryEventInput {
  eventName: string;
  eventTime: string;
  gameSessionId?: string;
  payload?: Record<string, unknown>;
}

export class TelemetryService {
  constructor(private readonly prisma: PrismaClient) {}

  async ingestBatch(
    userId: string | null,
    events: TelemetryEventInput[],
    meta: { appVersion?: string; platform?: string },
  ): Promise<number> {
    const data = events.map((e) => ({
      userId,
      eventName: e.eventName,
      eventTime: new Date(e.eventTime),
      gameSessionId: e.gameSessionId ?? null,
      payloadJson: (e.payload as object) ?? undefined,
      appVersion: meta.appVersion ?? null,
      platform: meta.platform ?? null,
      buildType: null,
    }));

    const result = await this.prisma.telemetryEvent.createMany({ data });
    return result.count;
  }
}
