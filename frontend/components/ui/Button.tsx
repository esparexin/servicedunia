'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'accent' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[var(--brand-primary)] hover:bg-[var(--brand-primary-hover)] text-white border border-transparent',
  accent: 'bg-[var(--brand-green)] hover:bg-[var(--brand-green-hover)] text-white border border-transparent',
  secondary: 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[var(--brand-primary)] border border-[#BFDBFE]',
  danger: 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200',
  ghost: 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200',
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

/** Accessible button primitive enforcing WCAG 2.2 AA touch targets and logo-derived tokens. */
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
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...rest}
    >
      {loading ? 'Processing...' : children}
    </button>
  );
}
