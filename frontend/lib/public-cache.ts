export const PUBLIC_CATALOG_TAG = 'public-catalog';
export const MAX_LKG_ENTRIES = 250;
export const MAX_LKG_AGE_MS = 24 * 60 * 60 * 1000;

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_REVALIDATE_SECONDS = 300;

interface LkgEntry {
  payload: unknown;
  cachedAt: number;
}

const lkgStore = new Map<string, LkgEntry>();
const inFlightRequests = new Map<string, Promise<{ payload: unknown; fromCache: boolean }>>();
let cacheEpoch = 0;

export class PublicApiError extends Error {
  status: number;
  isNotFound: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PublicApiError';
    this.status = status;
    this.isNotFound = status === 404;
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
  return cacheEpoch;
}

export function invalidatePublicCache(keys?: string[]): void {
  cacheEpoch += 1;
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
      const body = (await res.json().catch(() => ({}))) as T & {
        success?: boolean;
        error?: string;
        message?: string;
      };

      if (res.status === 404) {
        lkgStore.delete(key);
        throw new PublicApiError(body?.error || body?.message || 'Resource not found', 404);
      }

      if (!res.ok || body?.success === false) {
        throw new PublicApiError(body?.error || body?.message || `Upstream error (${res.status})`, res.status || 503);
      }

      writeLkgEntry(key, body, maxEntries);
      return { payload: body, fromCache: false };
    } catch (err) {
      if (isNotFoundError(err)) throw err;
      const fallback = readValidLkgEntry<T>(key, maxAgeMs);
      if (fallback !== null) {
        return { payload: fallback, fromCache: true };
      }
      throw err;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  if (!options.fetcher) {
    inFlightRequests.set(key, requestPromise as Promise<{ payload: unknown; fromCache: boolean }>);
  }
  return requestPromise;
}
