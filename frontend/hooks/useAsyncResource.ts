'use client';

import { useCallback, useEffect, useState, type DependencyList } from 'react';
import type { ErrorCode } from '@servicedunia/contracts';
import { AppApiError } from '@/lib/http-client';

export interface AsyncResourceState<T> {
  data: T;
  loading: boolean;
  error: string;
  errorStatus?: number;
  errorCode?: ErrorCode;
  retryable: boolean;
  reload: () => void;
  setData: React.Dispatch<React.SetStateAction<T>>;
}

/**
 * Load async client data safely without triggering synchronous setState inside effects.
 */
export function useAsyncResource<T>(
  loader: () => Promise<T>,
  initialData: T,
  deps: DependencyList,
  enabled = true,
): AsyncResourceState<T> {
  const [data, setData] = useState<T>(initialData);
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
        return loader();
      })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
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
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  return { data, loading, error, errorStatus, errorCode, retryable, reload, setData };
}
