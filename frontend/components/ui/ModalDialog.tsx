'use client';

import { useId, type ReactNode } from 'react';
import { useModalDialog } from '@/hooks/useModalDialog';
import { Button } from './Button';

export interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  maxWidthClass?: string;
}

/**
 * Native top-layer modal `<dialog>` with inert background, Escape close, and backdrop light-dismiss.
 */
export function ModalDialog({
  open,
  onClose,
  title,
  children,
  maxWidthClass = 'max-w-[34rem]',
}: ModalDialogProps) {
  const titleId = useId();
  const { dialogRef, handleClose, handleBackdropPointerDown } = useModalDialog(open, onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onPointerDown={handleBackdropPointerDown}
      className={`sd-dialog w-full ${maxWidthClass}`}
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 id={titleId} className="text-base sm:text-lg font-bold text-[var(--brand-text)]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="sd-compact min-w-[36px] min-h-[36px] shrink-0 inline-flex items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)] transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Accessible modal confirmation dialog replacing native browser confirm() prompts. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = true,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <ModalDialog open={open} onClose={onCancel} title={title} maxWidthClass="max-w-md">
      <p className="text-sm text-[var(--brand-muted)] mb-4">{message}</p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button size="sm" variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </ModalDialog>
  );
}
