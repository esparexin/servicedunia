'use client';

import { useCallback, useEffect, useState, type DependencyList } from 'react';

export interface AsyncResourceState<T> {
  data: T;
  loading: boolean;
  error: string;
  errorStatus?: number;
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
        }
        return loader();
      })
      .then((result) => {
        if (!cancelled) {
          setData(result);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          const typedErr = err as Error & { status?: number };
          setError(typedErr instanceof Error ? typedErr.message : 'Request failed');
          setErrorStatus(typedErr?.status);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, tick, ...deps]);

  return { data, loading, error, errorStatus, reload, setData };
}
