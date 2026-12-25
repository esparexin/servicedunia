'use client';

import { useCallback, useEffect, useState } from 'react';

/**
 * Attaches browser unload guard only while a form has unsaved edits,
 * and coordinates in-app discard confirmation without touching browser storage.
 */
export function useUnsavedChangesGuard(isDirty: boolean) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    if (!isDirty || typeof window === 'undefined') return undefined;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  const guardAction = useCallback(
    (proceed: () => void) => {
      if (!isDirty) {
        proceed();
        return;
      }
      setPendingAction(() => proceed);
      setConfirmOpen(true);
    },
    [isDirty],
  );

  const confirmDiscard = useCallback(() => {
    const fn = pendingAction;
    setConfirmOpen(false);
    setPendingAction(null);
    fn?.();
  }, [pendingAction]);

  const cancelDiscard = useCallback(() => {
    setConfirmOpen(false);
    setPendingAction(null);
  }, []);

  return { confirmOpen, guardAction, confirmDiscard, cancelDiscard };
}
