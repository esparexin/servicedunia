'use client';

import { useId, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';

interface QuoteSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  onClear?: () => void;
  onClose?: () => void;
  onSubmit?: (event: FormEvent) => void;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  label?: string;
  compact?: boolean;
  className?: string;
}

/** Centralized e-commerce search input supporting standalone and header-expandable modes. */
export function QuoteSearchInput({
  value,
  onChange,
  inputRef,
  onClear,
  onClose,
  onSubmit,
  onKeyDown,
  placeholder = 'Search cameras, NVR, PoE switches, model, MPN, or SKU...',
  label = 'Search hardware catalogue',
  compact = false,
  className = 'w-full',
}: QuoteSearchInputProps) {
  const inputId = useId();
  const handleClear = () => (onClear ? onClear() : onChange(''));
  const heightCls = compact ? 'min-h-[40px] h-10 rounded-lg bg-[var(--brand-surface-subtle)] focus:bg-white' : 'min-h-[44px] lg:min-h-[42px] rounded-xl bg-white';
  const rightPadCls = onClose ? (value ? 'pr-20' : 'pr-10') : 'pr-10';

  return (
    <search className={className}>
      <form onSubmit={onSubmit ?? ((e) => e.preventDefault())} className="relative flex items-center">
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <SearchIcon className="pointer-events-none absolute left-3 h-4 w-4 shrink-0 text-[var(--brand-muted)]" />
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className={[
            'w-full border border-[var(--brand-border-strong)] pl-9',
            heightCls,
            rightPadCls,
            'text-base sm:text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] transition-colors',
            'focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-focus)]/20',
          ].join(' ')}
        />
        <div className="absolute right-1 flex items-center gap-0.5">
          {value && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={handleClear}
              className={
                onClose
                  ? 'sd-compact inline-flex min-h-[32px] items-center rounded-md px-2 text-xs font-medium text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]'
                  : 'sd-compact inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]'
              }
            >
              {onClose ? 'Clear' : <CloseIcon className="w-4 h-4 shrink-0" />}
            </button>
          )}
          {onClose && (
            <button
              type="button"
              aria-label="Close search"
              onClick={onClose}
              className="sd-compact inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]"
            >
              <CloseIcon className="w-4 h-4 shrink-0" />
            </button>
          )}
        </div>
      </form>
    </search>
  );
}
