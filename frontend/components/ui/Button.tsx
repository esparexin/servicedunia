'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'success' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white border border-transparent',
  accent: 'bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white border border-transparent',
  secondary: 'bg-[var(--brand-primary-light)] hover:bg-[#DCEFF7] text-[var(--brand-primary)] border border-[var(--brand-info-border)]',
  success: 'bg-[var(--brand-success-bg)] hover:bg-[#DCFCE7] text-[var(--brand-success)] border border-[var(--brand-success-border)]',
  danger: 'bg-[var(--brand-error-bg)] hover:bg-[#FEE2E2] text-[var(--brand-error)] border border-[var(--brand-error-border)]',
  ghost: 'bg-white hover:bg-slate-100 text-slate-700 border border-[var(--brand-border)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-2 text-xs min-h-[36px] rounded-lg',
  md: 'px-5 py-2.5 text-sm min-h-[44px] rounded-lg',
  lg: 'px-6 py-3 text-base min-h-[48px] rounded-lg',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children: ReactNode;
}

/** Accessible button primitive enforcing WCAG 2.2 AA touch targets and layout-stable loading state. */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading && (
        <svg className="w-4 h-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
          <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}

/** Accessible toggle chip for selecting presets or quick-fill options. */
export function ChoiceChip({
  selected,
  className = '',
  children,
  ...rest
}: { selected: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={`px-2.5 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
        selected
          ? 'bg-[var(--brand-primary-light)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
          : 'bg-white border-[var(--brand-border)] text-slate-700 hover:bg-slate-50'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
