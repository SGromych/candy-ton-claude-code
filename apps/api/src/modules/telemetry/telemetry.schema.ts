export const telemetryEventSchema = {
  type: 'object',
  required: ['eventName', 'eventTime'],
  properties: {
    eventName: { type: 'string', minLength: 1 },
    eventTime: { type: 'string', format: 'date-time' },
    gameSessionId: { type: 'string', format: 'uuid' },
    payload: { type: 'object', additionalProperties: true },
  },
} as const;

export const telemetryBatchBodySchema = {
  type: 'object',
  required: ['events'],
  properties: {
    events: {
      type: 'array',
      items: telemetryEventSchema,
      minItems: 1,
      maxItems: 100,
    },
  },
} as const;

export const telemetryBatchResponseSchema = {
  type: 'object',
  properties: {
    accepted: { type: 'integer' },
  },
} as const;
