// Bot environment configuration.

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const env = {
  botToken: required('BOT_TOKEN'),
  apiBaseUrl: optional('API_BASE_URL', 'http://localhost:4000'),
  miniAppUrl: optional('MINI_APP_URL', 'https://t.me/your_bot/app'),
} as const;
