'use client';

import { useCallback, useEffect, useRef } from 'react';

/** Synchronize a React open boolean with a native top-layer `<dialog>` element. */
export function useModalDialog(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleBackdropPointerDown = useCallback(
    (event: React.PointerEvent<HTMLDialogElement>) => {
      if (event.target === dialogRef.current) {
        dialogRef.current?.close();
      }
    },
    [],
  );

  return { dialogRef, handleClose, handleBackdropPointerDown };
}
