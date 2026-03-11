// Common types shared across all packages

export type Uuid = string;

export type Timestamp = string; // ISO 8601

export type Platform = 'ios' | 'android' | 'tdesktop' | 'web' | 'unknown';

export type GameMode = 'classic';

export type SessionStatus = 'active' | 'finished' | 'expired' | 'abandoned';

export type VerificationStatus = 'pending' | 'accepted' | 'rejected' | 'skipped';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
