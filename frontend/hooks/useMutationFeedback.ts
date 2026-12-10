'use client';

import { useCallback, useState } from 'react';

export interface MutationNotice {
  tone: 'success' | 'error';
  message: string;
}

/** Shared mutation busy/notice state helper eliminating duplicated try/catch/finally blocks. */
export function useMutationFeedback() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<MutationNotice | null>(null);

  const runMutation = useCallback(
    async <T,>(task: () => Promise<T>, successMessage?: string, fallbackError = 'Operation failed.'): Promise<T | null> => {
      setBusy(true);
      setNotice(null);
      try {
        const result = await task();
        if (successMessage) {
          setNotice({ tone: 'success', message: successMessage });
        }
        return result;
      } catch (err: unknown) {
        setNotice({ tone: 'error', message: err instanceof Error ? err.message : fallbackError });
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return { busy, notice, setNotice, clearNotice: () => setNotice(null), runMutation };
}
