import {
  API_ENDPOINTS,
  ERROR_CODES,
  isRetryableErrorCode,
  resolveErrorDescriptor,
  statusToErrorCode,
  type ApiError,
  type ErrorAudience,
  type ErrorCode,
} from '@servicedunia/contracts';

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const ASSET_BASE = API_BASE.replace(/\/api\/?$/, '') || 'http://localhost:5000';
const DEFAULT_REQUEST_TIMEOUT_MS = 15000;
const UPLOAD_REQUEST_TIMEOUT_MS = 30000;

export class AppApiError extends Error {
  status: number;
  code: ErrorCode;
  fieldErrors: Record<string, string>;
  retryable: boolean;
  requestId?: string;
  isCancelled: boolean;
  isTimeout: boolean;
  isOffline: boolean;

  constructor(opts: {
    message: string;
    status: number;
    code: ErrorCode;
    fieldErrors?: Record<string, string>;
    retryable?: boolean;
    requestId?: string;
    isCancelled?: boolean;
    isTimeout?: boolean;
    isOffline?: boolean;
  }) {
    super(opts.message);
    this.name = 'AppApiError';
    this.status = opts.status;
    this.code = opts.code;
    this.fieldErrors = opts.fieldErrors || {};
    this.retryable = opts.retryable ?? isRetryableErrorCode(opts.code);
    this.requestId = opts.requestId;
    this.isCancelled = Boolean(opts.isCancelled);
    this.isTimeout = Boolean(opts.isTimeout);
    this.isOffline = Boolean(opts.isOffline);
  }
}

type SessionExpiredListener = () => void;
const sessionExpiredListeners = new Set<SessionExpiredListener>();

export function onStaffSessionExpired(listener: SessionExpiredListener): () => void {
  sessionExpiredListeners.add(listener);
  return () => {
    sessionExpiredListeners.delete(listener);
  };
}

function notifyStaffSessionExpired(): void {
  for (const listener of sessionExpiredListeners) {
    listener();
  }
}

export function resolveAssetUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return path.startsWith('/uploads/') ? `${ASSET_BASE}${path}` : path;
}

export interface RequestJsonOptions extends RequestInit {
  timeoutMs?: number;
  audience?: ErrorAudience;
}

/**
 * Unified HTTP JSON client with timeout, cancellation/offline detection,
 * safe non-JSON proxy response handling, and session-expiry notification.
 */
export async function requestJson<T>(path: string, options?: RequestJsonOptions): Promise<T> {
  const audience = options?.audience ?? 'staff';
  const isFormData = typeof FormData !== 'undefined' && options?.body instanceof FormData;
  const hasBody = options?.body !== undefined && options?.body !== null;
  const timeoutMs = options?.timeoutMs ?? (isFormData ? UPLOAD_REQUEST_TIMEOUT_MS : DEFAULT_REQUEST_TIMEOUT_MS);
  const headers: HeadersInit =
    isFormData || !hasBody
      ? { ...options?.headers }
      : { 'Content-Type': 'application/json', ...options?.headers };

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const desc = resolveErrorDescriptor(ERROR_CODES.NETWORK_ERROR, audience, undefined, 0);
    throw new AppApiError({ message: desc.message, status: 0, code: ERROR_CODES.NETWORK_ERROR, isOffline: true });
  }

  const controller = new AbortController();
  let timedOut = false;
  let callerAborted = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const callerSignal = options?.signal;
  const onCallerAbort = () => {
    callerAborted = true;
    controller.abort();
  };
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      throw new AppApiError({
        message: 'Request was cancelled.',
        status: 0,
        code: ERROR_CODES.REQUEST_CANCELLED,
        isCancelled: true,
        retryable: false,
      });
    }
    callerSignal.addEventListener('abort', onCallerAbort, { once: true });
  }

  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers, signal: controller.signal });
    const rawText = await res.text();
    let parsed: (T & Partial<ApiError> & { message?: string }) | null = null;
    if (rawText) {
      try {
        parsed = JSON.parse(rawText) as T & Partial<ApiError> & { message?: string };
      } catch {
        parsed = null;
      }
    }

    if (!res.ok) {
      const code = parsed?.code || statusToErrorCode(res.status);
      const desc = resolveErrorDescriptor(code, audience, parsed?.error || parsed?.message, res.status);
      const retryHeader = res.status === 429 ? res.headers.get('Retry-After') : null;
      const retrySec = retryHeader && /^\d+$/.test(retryHeader.trim()) ? Number(retryHeader.trim()) : 0;
      const finalMessage = retrySec > 0
        ? `${desc.message} Try again in ${retrySec >= 60 ? `${Math.ceil(retrySec / 60)} minute(s)` : `${retrySec} second(s)`}.`
        : desc.message;
      if (typeof window !== 'undefined' && res.status === 401 && path.startsWith('/admin') && path !== API_ENDPOINTS.ADMIN.LOGIN) {
        if (sessionExpiredListeners.size > 0) {
          notifyStaffSessionExpired();
        } else {
          localStorage.removeItem('adminToken');
          localStorage.removeItem('adminUser');
        }
      }
      throw new AppApiError({
        message: finalMessage,
        status: res.status,
        code,
        fieldErrors: parsed?.fieldErrors,
        retryable: parsed?.retryable ?? desc.retryable,
        requestId: parsed?.requestId || res.headers.get('X-Request-Id') || undefined,
      });
    }

    if (!parsed) {
      const desc = resolveErrorDescriptor(ERROR_CODES.BAD_GATEWAY, audience, undefined, 502);
      throw new AppApiError({
        message: desc.message,
        status: 502,
        code: ERROR_CODES.BAD_GATEWAY,
        retryable: true,
      });
    }

    return parsed;
  } catch (err: unknown) {
    if (err instanceof AppApiError) throw err;
    if (callerAborted) {
      throw new AppApiError({
        message: 'Request was cancelled.',
        status: 0,
        code: ERROR_CODES.REQUEST_CANCELLED,
        isCancelled: true,
        retryable: false,
      });
    }
    if (timedOut || (err instanceof Error && err.name === 'TimeoutError')) {
      const desc = resolveErrorDescriptor(ERROR_CODES.TIMEOUT, audience, undefined, 408);
      throw new AppApiError({
        message: desc.message,
        status: 408,
        code: ERROR_CODES.TIMEOUT,
        isTimeout: true,
        retryable: true,
      });
    }
    const desc = resolveErrorDescriptor(ERROR_CODES.NETWORK_ERROR, audience, undefined, 0);
    throw new AppApiError({
      message: desc.message,
      status: 0,
      code: ERROR_CODES.NETWORK_ERROR,
      isOffline: true,
      retryable: true,
    });
  } finally {
    clearTimeout(timer);
    if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
  }
}
