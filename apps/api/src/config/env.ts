// API environment configuration
// All values are read from process.env

export function required(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

export const config = {
  port: Number(optional('PORT', '4000')),
  host: optional('HOST', '0.0.0.0'),
  nodeEnv: optional('NODE_ENV', 'development'),
  logLevel: optional('LOG_LEVEL', 'info'),

  database: {
    url: optional('DATABASE_URL', 'postgresql://postgres:postgres@localhost:5432/90smatch'),
  },

  redis: {
    url: optional('REDIS_URL', 'redis://localhost:6379'),
  },

  jwt: {
    secret: optional('JWT_SECRET', 'dev-secret-change-in-production'),
    expiresIn: optional('JWT_EXPIRES_IN', '7d'),
  },

  telegram: {
    botToken: required('TG_BOT_TOKEN'),
    botSecret: optional('TG_BOT_SECRET', ''),
  },

  cors: {
    origin: optional('CORS_ORIGIN', '*'),
  },
} as const;
