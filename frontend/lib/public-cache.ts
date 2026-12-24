export const PUBLIC_CATALOG_TAG = 'public-catalog';

const DEFAULT_TIMEOUT_MS = 5000;
const DEFAULT_REVALIDATE_SECONDS = 300;
const lkgStore = new Map<string, unknown>();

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

export function invalidatePublicCache(keys?: string[]): void {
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

export interface FetchPublicOptions {
  cacheKey?: string;
  tags?: string[];
  timeoutMs?: number;
  revalidateSeconds?: number;
  fetcher?: typeof fetch;
}

/**
 * Fetch a public JSON endpoint with Last-Known-Good (LKG) fallback on transient outages.
 * Genuine 404 responses evict any stale LKG entry and propagate so unpublished/archived routes 404 cleanly.
 */
export async function fetchPublicResource<T>(
  url: string,
  options: FetchPublicOptions = {},
): Promise<{ payload: T; fromCache: boolean }> {
  const key = options.cacheKey || url;
  const doFetch = options.fetcher || fetch;
  const revalidateSeconds = options.revalidateSeconds ?? DEFAULT_REVALIDATE_SECONDS;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const tags = Array.from(new Set([PUBLIC_CATALOG_TAG, ...(options.tags || [])]));

  const init: RequestInit & { next?: { revalidate: number; tags: string[] } } = {
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    next: { revalidate: revalidateSeconds, tags },
  };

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

    lkgStore.set(key, body);
    return { payload: body, fromCache: false };
  } catch (err) {
    if (isNotFoundError(err)) {
      throw err;
    }
    if (lkgStore.has(key)) {
      return { payload: lkgStore.get(key) as T, fromCache: true };
    }
    throw err;
  }
}
