'use client';

import type { ReactNode } from 'react';

export type BannerTone = 'loading' | 'empty' | 'error' | 'success' | 'info';

const TONE_CLASSES: Record<BannerTone, string> = {
  loading: 'bg-white border-blue-100 text-blue-700',
  empty: 'bg-white border-slate-200 text-slate-600',
  error: 'bg-red-50 border-red-200 text-red-800',
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  info: 'bg-blue-50 border-blue-200 text-blue-900',
};

export interface StateBannerProps {
  tone: BannerTone;
  message: string;
  action?: ReactNode;
  onDismiss?: () => void;
}

/** Standardized accessible status, loading, empty, success, and error feedback panel. */
export function StateBanner({ tone, message, action, onDismiss }: StateBannerProps) {
  const role = tone === 'error' ? 'alert' : 'status';
  const liveMode = tone === 'error' ? 'assertive' : 'polite';

  return (
    <div
      role={role}
      aria-live={liveMode}
      className={`rounded-xl border px-4 py-3 text-sm font-semibold flex flex-wrap items-center justify-between gap-3 ${TONE_CLASSES[tone]}`}
    >
      <span className={tone === 'loading' ? 'animate-pulse' : ''}>{message}</span>
      <div className="flex items-center gap-2">
        {action}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="text-xs underline font-bold px-2 py-1 rounded hover:opacity-80"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}
