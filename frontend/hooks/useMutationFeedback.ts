'use client';

import { useCallback, useState } from 'react';
import type { ErrorCode } from '@servicedunia/contracts';
import { AppApiError } from '@/lib/http-client';

export interface MutationNotice {
  tone: 'success' | 'error' | 'warning';
  message: string;
  code?: ErrorCode;
  retryable?: boolean;
}

/** Shared mutation busy/notice/fieldErrors helper eliminating duplicated try/catch blocks. */
export function useMutationFeedback() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<MutationNotice | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const clearNotice = useCallback(() => {
    setNotice(null);
  }, []);

  const clearFieldError = useCallback((field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const runMutation = useCallback(
    async <T,>(
      task: () => Promise<T>,
      successMessage?: string,
      fallbackError = 'Operation failed.',
    ): Promise<T | null> => {
      setBusy(true);
      setNotice(null);
      setFieldErrors({});
      try {
        const result = await task();
        if (successMessage) {
          setNotice({ tone: 'success', message: successMessage });
        }
        return result;
      } catch (err: unknown) {
        if (err instanceof AppApiError) {
          setFieldErrors(err.fieldErrors);
          setNotice({
            tone: err.status === 401 ? 'warning' : 'error',
            message: err.message || fallbackError,
            code: err.code,
            retryable: err.retryable,
          });
        } else {
          setNotice({
            tone: 'error',
            message: err instanceof Error ? err.message : fallbackError,
          });
        }
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return {
    busy,
    notice,
    fieldErrors,
    setNotice,
    setFieldErrors,
    clearFieldError,
    clearNotice,
    runMutation,
  };
}
