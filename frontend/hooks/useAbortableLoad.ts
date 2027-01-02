'use client';

import { useEffect, useRef } from 'react';

/** Runs an AbortController-guarded async load whenever `loadKey` is non-empty and changes. */
export function useAbortableLoad<T>(
  loadKey: string,
  loader: (signal: AbortSignal) => Promise<T>,
  onSuccess: (data: T) => void,
  onError: (err: unknown) => void,
): void {
  const loaderRef = useRef(loader);
  const successRef = useRef(onSuccess);
  const errorRef = useRef(onError);
  useEffect(() => {
    loaderRef.current = loader;
    successRef.current = onSuccess;
    errorRef.current = onError;
  });

  useEffect(() => {
    if (!loadKey) return undefined;
    const c = new AbortController();
    loaderRef.current(c.signal)
      .then((data) => { if (!c.signal.aborted) successRef.current(data); })
      .catch((err: unknown) => { if (!c.signal.aborted) errorRef.current(err); });
    return () => c.abort();
  }, [loadKey]);
}
