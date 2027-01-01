import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--brand-surface-subtle)] text-[var(--brand-muted)] border-[var(--brand-border)]',
  success: 'bg-[var(--brand-success-bg)] text-[var(--brand-success)] border-[var(--brand-success-border)]',
  warning: 'bg-[var(--brand-warning-bg)] text-[var(--brand-warning)] border-[var(--brand-warning-border)]',
  danger: 'bg-[var(--brand-error-bg)] text-[var(--brand-error)] border-[var(--brand-error-border)]',
  info: 'bg-[var(--brand-info-bg)] text-[var(--brand-info)] border-[var(--brand-info-border)]',
  accent: 'bg-[var(--brand-accent-light)] text-[var(--brand-accent)] border-[var(--brand-success-border)]',
};

export interface StatusBadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** Semantic status tag shared across operational tables and CMS cards. */
export function StatusBadge({ tone = 'neutral', icon, children, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${BADGE_CLASSES[tone]} ${className}`}
    >
      {icon}
      <span>{children}</span>
    </span>
  );
}
