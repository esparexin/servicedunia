'use client';

import { useEffect, useState } from 'react';

/** Centralized debounce interval (ms) for server-side search inputs. */
export const SEARCH_DEBOUNCE_MS = 250;

/** Return a debounced copy of a rapidly changing search or filter value. */
export function useDebouncedValue<T>(value: T, delayMs = SEARCH_DEBOUNCE_MS): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
