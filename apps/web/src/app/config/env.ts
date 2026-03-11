// Environment configuration for apps/web
// All VITE_ prefixed variables are injected at build time

export const env = {
  apiBaseUrl: import.meta.env['VITE_API_BASE_URL'] as string ?? 'http://localhost:4000',
  appVersion: import.meta.env['VITE_APP_VERSION'] as string ?? '0.0.1',
  telegramDebug: import.meta.env['VITE_TELEGRAM_DEBUG'] === 'true',
  sentryDsn: import.meta.env['VITE_SENTRY_DSN'] as string | undefined,
} as const;
