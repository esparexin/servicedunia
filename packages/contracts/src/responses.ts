import { z } from 'zod';

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  LINK_EXPIRED: 'LINK_EXPIRED',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNPROCESSABLE_ENTITY: 'UNPROCESSABLE_ENTITY',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  BAD_GATEWAY: 'BAD_GATEWAY',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  GATEWAY_TIMEOUT: 'GATEWAY_TIMEOUT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  TIMEOUT: 'TIMEOUT',
  REQUEST_CANCELLED: 'REQUEST_CANCELLED',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

const ERROR_CODE_VALUES = Object.values(ERROR_CODES) as [ErrorCode, ...ErrorCode[]];

export const apiErrorSchema = z.object({
  success: z.literal(false),
  error: z.string().min(1),
  code: z.enum(ERROR_CODE_VALUES).optional(),
  path: z.string().optional(),
  status: z.number().int().min(0).max(599).optional(),
  fieldErrors: z.record(z.string(), z.string()).optional(),
  retryable: z.boolean().optional(),
  requestId: z.string().optional(),
});

export function createApiSuccessSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.literal(true),
    data: dataSchema,
    path: z.string().optional(),
    status: z.number().int().min(100).max(599).optional(),
  });
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  path?: string;
  status?: number;
}

export interface ApiError {
  success: false;
  error: string;
  code?: ErrorCode;
  path?: string;
  status?: number;
  fieldErrors?: Record<string, string>;
  retryable?: boolean;
  requestId?: string;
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

export const healthDtoSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  ready: z.boolean(),
  uptimeSeconds: z.number().int().nonnegative(),
});

export const messageResponseDtoSchema = z.object({
  message: z.string().min(1),
});
