import type { ReactNode } from 'react';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  success: 'bg-[#F4FAEB] text-[#2E6F00] border-[#BCE38A]',
  warning: 'bg-amber-50 text-amber-900 border-amber-200',
  danger: 'bg-red-50 text-red-800 border-red-200',
  info: 'bg-[#EFF6FF] text-[#006BB6] border-[#BFDBFE]',
  accent: 'bg-[#F4FAEB] text-[#2E6F00] border-[#BCE38A]',
};

export interface StatusBadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

/** Semantic status tag shared across operational tables and CMS cards. */
export function StatusBadge({ tone = 'neutral', children, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide border ${BADGE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
