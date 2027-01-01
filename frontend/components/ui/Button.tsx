'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'outline' | 'success' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white border border-transparent',
  accent: 'bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white border border-transparent',
  secondary: 'bg-[var(--brand-primary-light)] hover:bg-[#DCEFF7] text-[var(--brand-primary)] border border-[var(--brand-info-border)]',
  outline: 'bg-[var(--brand-surface)] hover:bg-[var(--brand-primary-light)] text-[var(--brand-primary)] border border-[var(--brand-primary)]',
  success: 'bg-[var(--brand-success-bg)] hover:bg-[#DCFCE7] text-[var(--brand-success)] border border-[var(--brand-success-border)]',
  danger: 'bg-[var(--brand-error-bg)] hover:bg-[#FEE2E2] text-[var(--brand-error)] border border-[var(--brand-error-border)]',
  ghost: 'bg-[var(--brand-surface)] hover:bg-[var(--brand-surface-subtle)] text-[var(--brand-text)] border border-[var(--brand-border)]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'sd-compact px-3 py-1.5 text-xs min-h-[36px] rounded-lg',
  md: 'px-4 py-2 text-sm min-h-[44px] rounded-lg',
  lg: 'px-6 py-3 text-base min-h-[48px] rounded-lg',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  iconOnly?: boolean;
  children?: ReactNode;
}

/** Accessible button primitive enforcing touch targets, icon sizing, and loading stability. */
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconOnly = false,
  disabled,
  type = 'button',
  title,
  className = '',
  children,
  ...rest
}: ButtonProps) {
  const iconOnlyWidth = iconOnly ? (size === 'sm' ? 'w-9 px-0' : size === 'lg' ? 'w-12 px-0' : 'w-11 px-0') : '';
  const resolvedTitle = title ?? (iconOnly ? rest['aria-label'] : undefined);
  return (
    <button
      type={type}
      disabled={disabled || loading}
      title={resolvedTitle}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${iconOnlyWidth} ${className}`}
      {...rest}
    >
      {loading ? (
        <svg className="w-4 h-4 shrink-0 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
          <path d="M12 3a9 9 0 0 1 9 9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : icon}
      {!iconOnly && children !== undefined && <span>{children}</span>}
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
      className={`sd-compact inline-flex items-center justify-center whitespace-nowrap px-2.5 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
        selected
          ? 'bg-[var(--brand-primary-light)] border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
          : 'bg-[var(--brand-surface)] border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)]'
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
