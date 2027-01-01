'use client';

import type { ReactNode } from 'react';

export type BannerTone = 'loading' | 'empty' | 'error' | 'warning' | 'success' | 'info';

const TONE_CLASSES: Record<BannerTone, string> = {
  loading: 'bg-white border-[var(--brand-border)] text-[var(--brand-primary)]',
  empty: 'bg-white border-[var(--brand-border)] text-[var(--brand-muted)]',
  error: 'bg-[var(--brand-error-bg)] border-[var(--brand-error-border)] text-[var(--brand-error)]',
  warning: 'bg-[var(--brand-warning-bg)] border-[var(--brand-warning-border)] text-[var(--brand-warning)]',
  success: 'bg-[var(--brand-success-bg)] border-[var(--brand-success-border)] text-[var(--brand-success)]',
  info: 'bg-[var(--brand-info-bg)] border-[var(--brand-info-border)] text-[var(--brand-info)]',
};

function ToneIcon({ tone }: { tone: BannerTone }) {
  if (tone === 'loading') {
    return (
      <svg className="w-4 h-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
        <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (tone === 'success') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M5 13l4 4L19 7" />
      </svg>
    );
  }
  if (tone === 'error' || tone === 'warning') {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2.1}
          d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeWidth={2} />
      <path strokeLinecap="round" strokeWidth={2.1} d="M12 11v5m0-8h.01" />
    </svg>
  );
}

export interface StateBannerProps {
  tone: BannerTone;
  message: string;
  submessage?: string;
  action?: ReactNode;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
}

/** Standardized accessible status, loading, empty, warning, success, and error feedback panel. */
export function StateBanner({ tone, message, submessage, action, onRetry, retryLabel = 'Retry', onDismiss }: StateBannerProps) {
  const role = tone === 'error' ? 'alert' : 'status';
  const liveMode = tone === 'error' ? 'assertive' : 'polite';

  return (
    <div
      role={role}
      aria-live={liveMode}
      className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm font-semibold flex flex-wrap items-center justify-between gap-2.5 ${TONE_CLASSES[tone]}`}
    >
      <div className="flex items-start gap-2 min-w-0 flex-1">
        <span className="mt-0.5">
          <ToneIcon tone={tone} />
        </span>
        <div className="min-w-0">
          <p className="leading-snug break-words">{message}</p>
          {submessage && <p className="text-xs font-medium opacity-90 mt-0.5 leading-snug">{submessage}</p>}
        </div>
      </div>
      {(action || onRetry || onDismiss) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="sd-compact text-xs underline font-bold px-2.5 py-1 rounded hover:opacity-80 min-h-[36px]"
            >
              {retryLabel}
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="sd-compact text-xs underline font-bold px-2 py-1 rounded hover:opacity-80 min-h-[36px]"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </div>
  );
}
