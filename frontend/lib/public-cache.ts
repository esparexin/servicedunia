import { ERROR_CODES, formatErrorDigest, statusToErrorCode, type ErrorCode } from '@servicedunia/contracts';

export const PUBLIC_CATALOG_TAG = 'public-catalog';
export const MAX_LKG_ENTRIES = 250;
export const MAX_LKG_AGE_MS = 24 * 60 * 60 * 1000;

const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_REVALIDATE_SECONDS = 300;

interface LkgEntry {
  payload: unknown;
  cachedAt: number;
}

interface PublicCacheGlobalState {
  lkgStore: Map<string, LkgEntry>;
  inFlightRequests: Map<string, Promise<{ payload: unknown; fromCache: boolean }>>;
  cacheEpoch: number;
}

const PUBLIC_CACHE_SYMBOL = Symbol.for('servicedunia.publicCacheState');
const globalHolder = globalThis as typeof globalThis & { [PUBLIC_CACHE_SYMBOL]?: PublicCacheGlobalState };
const cacheState: PublicCacheGlobalState =
  globalHolder[PUBLIC_CACHE_SYMBOL] ??
  (globalHolder[PUBLIC_CACHE_SYMBOL] = {
    lkgStore: new Map<string, LkgEntry>(),
    inFlightRequests: new Map<string, Promise<{ payload: unknown; fromCache: boolean }>>(),
    cacheEpoch: 0,
  });
const { lkgStore, inFlightRequests } = cacheState;

export class PublicApiError extends Error {
  status: number;
  code: ErrorCode;
  digest: string;
  isNotFound: boolean;

  constructor(message: string, status: number, code?: ErrorCode) {
    super(message);
    this.name = 'PublicApiError';
    this.status = status;
    this.code = code || statusToErrorCode(status);
    this.digest = formatErrorDigest(this.status, this.code);
    this.isNotFound = status === 404 && this.code === ERROR_CODES.NOT_FOUND;
  }
}

export function isNotFoundError(err: unknown): boolean {
  if (err instanceof PublicApiError) return err.isNotFound;
  return Boolean(err && typeof err === 'object' && (err as { status?: number }).status === 404);
}

export function isBuildPhase(): boolean {
  return process.env.NEXT_PHASE === 'phase-production-build';
}

export function getPublicCacheEpoch(): number {
  return cacheState.cacheEpoch;
}

export function invalidatePublicCache(keys?: string[]): void {
  cacheState.cacheEpoch += 1;
  if (!keys || keys.length === 0) {
    lkgStore.clear();
    return;
  }
  for (const key of keys) {
    lkgStore.delete(key);
  }
}

export function getPublicCacheKeys(): string[] {
  return Array.from(lkgStore.keys());
}

function writeLkgEntry(key: string, payload: unknown, maxEntries: number): void {
  if (lkgStore.has(key)) {
    lkgStore.delete(key);
  } else if (lkgStore.size >= maxEntries) {
    const oldestKey = lkgStore.keys().next().value;
    if (oldestKey !== undefined) lkgStore.delete(oldestKey);
  }
  lkgStore.set(key, { payload, cachedAt: Date.now() });
}

function readValidLkgEntry<T>(key: string, maxAgeMs: number): T | null {
  const entry = lkgStore.get(key);
  if (!entry) return null;
  if (Date.now() - entry.cachedAt > maxAgeMs) {
    lkgStore.delete(key);
    return null;
  }
  // Refresh LRU insertion order on hit.
  lkgStore.delete(key);
  lkgStore.set(key, entry);
  return entry.payload as T;
}

export interface FetchPublicOptions {
  cacheKey?: string;
  tags?: string[];
  timeoutMs?: number;
  revalidateSeconds?: number;
  maxEntries?: number;
  maxAgeMs?: number;
  fetcher?: typeof fetch;
  validatePayload?: (payload: unknown) => boolean;
}

function parseJsonObject<T>(rawText: string): (T & { success?: boolean; error?: string; message?: string; code?: ErrorCode }) | null {
  if (!rawText) return null;
  try {
    const candidate = JSON.parse(rawText);
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      return candidate as T & { success?: boolean; error?: string; message?: string; code?: ErrorCode };
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeUpstreamError(err: unknown): PublicApiError {
  if (err instanceof PublicApiError) return err;
  if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
    return new PublicApiError('Upstream request timed out', 504, ERROR_CODES.GATEWAY_TIMEOUT);
  }
  return new PublicApiError('Upstream service unavailable', 503, ERROR_CODES.SERVICE_UNAVAILABLE);
}

/**
 * Fetch a public JSON endpoint with bounded Last-Known-Good (LKG) fallback and in-flight coalescing.
 * Genuine 404 responses evict stale LKG entries and propagate so unpublished/archived routes 404 cleanly.
 */
export async function fetchPublicResource<T>(
  url: string,
  options: FetchPublicOptions = {},
): Promise<{ payload: T; fromCache: boolean }> {
  const key = options.cacheKey || url;
  const maxEntries = options.maxEntries ?? MAX_LKG_ENTRIES;
  const maxAgeMs = options.maxAgeMs ?? MAX_LKG_AGE_MS;

  if (!options.fetcher && inFlightRequests.has(key)) {
    return (await inFlightRequests.get(key)!) as { payload: T; fromCache: boolean };
  }

  const doFetch = options.fetcher || fetch;
  const revalidateSeconds = options.revalidateSeconds ?? DEFAULT_REVALIDATE_SECONDS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const tags = Array.from(new Set([PUBLIC_CATALOG_TAG, ...(options.tags || [])]));
  const init: RequestInit & { next?: { revalidate: number; tags: string[] } } = {
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    next: { revalidate: revalidateSeconds, tags },
  };

  const requestPromise = (async (): Promise<{ payload: T; fromCache: boolean }> => {
    try {
      const res = await doFetch(url, init);
      const contentType = (res.headers?.get?.('content-type') || '').toLowerCase();
      const rawText = await res.text();
      const body = parseJsonObject<T>(rawText);

      if (res.status === 404) {
        if (!contentType.includes('text/html') && body !== null) {
          lkgStore.delete(key);
          throw new PublicApiError(body.error || body.message || 'Resource not found', 404, ERROR_CODES.NOT_FOUND);
        }
        throw new PublicApiError('Upstream gateway returned an invalid 404 response', 502, ERROR_CODES.BAD_GATEWAY);
      }

      if (!res.ok) {
        const status = res.status >= 400 ? res.status : 503;
        const code = body?.code && Object.values(ERROR_CODES).includes(body.code) ? body.code : statusToErrorCode(status);
        throw new PublicApiError(body?.error || body?.message || `Upstream error (${status})`, status, code);
      }

      const validSchema = options.validatePayload ? options.validatePayload(body) : true;
      if (contentType.includes('text/html') || !body || body.success !== true || !validSchema) {
        throw new PublicApiError('Upstream returned a malformed response payload', 502, ERROR_CODES.BAD_GATEWAY);
      }

      writeLkgEntry(key, body, maxEntries);
      return { payload: body, fromCache: false };
    } catch (err) {
      const normalized = normalizeUpstreamError(err);
      if (isNotFoundError(normalized)) throw normalized;
      const fallback = readValidLkgEntry<T>(key, maxAgeMs);
      if (fallback !== null) {
        return { payload: fallback, fromCache: true };
      }
      throw normalized;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  if (!options.fetcher) {
    inFlightRequests.set(key, requestPromise as Promise<{ payload: unknown; fromCache: boolean }>);
  }
  return requestPromise;
}
