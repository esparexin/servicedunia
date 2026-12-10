export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export interface ApiSuccess<T> {
  success: true;
  data: T;
  path?: string;
  status?: number;
}

export interface ApiError {
  success: false;
  error: string;
  path?: string;
  status?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedList<T> {
  items: T[];
  pagination: PaginationMeta;
}
