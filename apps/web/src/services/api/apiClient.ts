// Typed fetch wrapper.
// All HTTP calls in apps/web must go through this client.

import { env } from '../../app/config/env';
import { gameStore } from '../../store/gameStore';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ApiErrorBody {
  message?: string;
  error?: string;
}

/**
 * Typed HTTP request.
 *
 * - Automatically attaches Bearer token from gameStore if available.
 * - Pass `token` explicitly to override (e.g. during auth when store is empty).
 * - Pass `skipAuth: true` to send without token.
 */
export async function request<T>(
  method: string,
  path: string,
  options?: {
    body?: unknown;
    token?: string;
    skipAuth?: boolean;
  },
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  const token = options?.token ?? (options?.skipAuth === true ? undefined : gameStore.token);
  if (token !== undefined && token !== null && token !== '') {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${env.apiBaseUrl}${path}`, {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : null,
  });

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    let code: string | undefined;
    try {
      const json = (await response.json()) as ApiErrorBody;
      if (typeof json.message === 'string') message = json.message;
      if (typeof json.error === 'string') code = json.error;
    } catch {
      // ignore parse errors
    }
    throw new ApiError(response.status, message, code);
  }

  return response.json() as Promise<T>;
}
