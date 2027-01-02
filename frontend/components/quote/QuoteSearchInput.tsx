'use client';

import { useId } from 'react';
import { CloseIcon, SearchIcon } from '@/components/ui/Icons';

interface QuoteSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  className?: string;
}

/** Dedicated e-commerce search input with touch-safe 44px height and iOS 1rem font sizing. */
export function QuoteSearchInput({
  value,
  onChange,
  placeholder = 'Search cameras, NVR, PoE switches, model, MPN, or SKU...',
  label = 'Search hardware catalogue',
  className = 'w-full',
}: QuoteSearchInputProps) {
  const inputId = useId();

  return (
    <search className={className}>
      <div className="relative flex items-center">
        <label htmlFor={inputId} className="sr-only">
          {label}
        </label>
        <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 shrink-0 text-[var(--brand-muted)]" />
        <input
          id={inputId}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={[
            'min-h-[44px] w-full rounded-xl border border-[var(--brand-border-strong)] bg-white pl-10 pr-10',
            'text-base sm:text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] transition-colors',
            'focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-focus)] lg:min-h-[42px]',
          ].join(' ')}
        />
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => onChange('')}
            className="sd-compact absolute right-1 inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]"
          >
            <CloseIcon className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>
    </search>
  );
}
