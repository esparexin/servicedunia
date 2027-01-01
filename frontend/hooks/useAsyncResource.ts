'use client';

import { useCallback, useEffect, useState, type DependencyList } from 'react';
import type { ErrorCode } from '@servicedunia/contracts';
import { AppApiError } from '@/lib/http-client';

export interface AsyncResourceState<T> {
  data: T;
  loading: boolean;
  initialLoading: boolean;
  error: string;
  errorStatus?: number;
  errorCode?: ErrorCode;
  retryable: boolean;
  reload: () => void;
  setData: React.Dispatch<React.SetStateAction<T>>;
}

export function isRequestAbortError(err: unknown): boolean {
  if (err instanceof AppApiError) return err.isCancelled;
  return err instanceof Error && err.name === 'AbortError';
}

/**
 * Load async client data safely with request cancellation and stale-response protection.
 */
export function useAsyncResource<T>(
  loader: (signal?: AbortSignal) => Promise<T>,
  initialData: T,
  deps: DependencyList,
  enabled = true,
): AsyncResourceState<T> {
  const [data, setData] = useState<T>(initialData);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [error, setError] = useState<string>('');
  const [errorStatus, setErrorStatus] = useState<number | undefined>(undefined);
  const [errorCode, setErrorCode] = useState<ErrorCode | undefined>(undefined);
  const [retryable, setRetryable] = useState(false);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => {
    setTick((current) => current + 1);
  }, []);

  useEffect(() => {
    if (!enabled) {
      Promise.resolve().then(() => setLoading(false));
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) {
          setLoading(true);
          setError('');
          setErrorStatus(undefined);
          setErrorCode(undefined);
          setRetryable(false);
        }
        return loader(controller.signal);
      })
      .then((result) => {
        if (!cancelled && !controller.signal.aborted) {
          setData(result);
          setHasLoaded(true);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled && !controller.signal.aborted && !isRequestAbortError(err)) {
          if (err instanceof AppApiError) {
            setError(err.message);
            setErrorStatus(err.status);
            setErrorCode(err.code);
            setRetryable(err.retryable);
          } else {
            const typedErr = err as Error & { status?: number };
            setError(typedErr instanceof Error ? typedErr.message : 'Request failed');
            setErrorStatus(typedErr?.status);
          }
        }
      })
      .finally(() => {
        if (!cancelled && !controller.signal.aborted) setLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  return { data, loading, initialLoading: loading && !hasLoaded, error, errorStatus, errorCode, retryable, reload, setData };
}
