'use client';

import { useId } from 'react';

export interface FilterOption {
  label: string;
  value: string;
}

export interface SearchFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder?: string;
  searchLabel?: string;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
  sortOptions?: FilterOption[];
  activeSort?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (sortBy: string, sortOrder?: 'asc' | 'desc') => void;
}

/** Semantic `<search>` bar with clean optional filter buttons for archives and tables. */
export function SearchFilterBar({
  query,
  onQueryChange,
  placeholder = 'Search...',
  searchLabel = 'Search items',
  filters,
  activeFilter,
  onFilterChange,
  sortOptions,
  activeSort,
  sortOrder = 'desc',
  onSortChange,
}: SearchFilterBarProps) {
  const inputId = useId();
  const sortId = useId();
  const hasSort = Boolean(sortOptions && sortOptions.length > 0 && onSortChange);

  return (
    <search className="space-y-2">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div
          className={`bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-3 min-h-[40px] flex items-center gap-2 w-full ${
            hasSort ? 'sm:max-w-md' : ''
          } focus-within:border-[var(--brand-primary)] transition-colors`}
        >
          <svg className="w-4 h-4 text-[var(--brand-muted)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <circle cx="11" cy="11" r="7" strokeWidth={2} />
            <path d="M20 20l-3.5-3.5" strokeWidth={2} strokeLinecap="round" />
          </svg>
          <label htmlFor={inputId} className="visually-hidden">
            {searchLabel}
          </label>
          <input
            id={inputId}
            type="search"
            placeholder={placeholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            className="w-full bg-transparent border-none py-1.5 text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)]/80 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
              className="sd-compact shrink-0 min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-text)] rounded-md"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {sortOptions && sortOptions.length > 0 && onSortChange && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs shrink-0 max-w-full">
            <label htmlFor={sortId} className="text-[var(--brand-muted)] font-semibold whitespace-nowrap">Sort:</label>
            <select
              id={sortId}
              aria-label="Sort field"
              value={activeSort || sortOptions[0]?.value || ''}
              onChange={(e) => onSortChange(e.target.value, sortOrder)}
              className="sd-compact sd-select h-9 min-w-0 max-w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] font-semibold text-[var(--brand-text)] px-2.5 rounded-lg focus:outline-none"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onSortChange(activeSort || sortOptions[0]?.value || '', sortOrder === 'asc' ? 'desc' : 'asc')}
              aria-label={`Sort direction: ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
              className={[
                'sd-compact shrink-0 min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border whitespace-nowrap',
                'border-[var(--brand-border)] bg-[var(--brand-surface)] hover:bg-[var(--brand-surface-subtle)] font-semibold text-[var(--brand-text)]',
              ].join(' ')}
            >
              <svg className={`w-3.5 h-3.5 shrink-0 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14m0 0l-5-5m5 5l5-5" />
              </svg>
              <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
            </button>
          </div>
        )}
      </div>

      {filters && filters.length > 0 && onFilterChange && (
        <div className="sd-pill-track py-0.5" role="group" aria-label="Filter items">
          {filters.map((option) => {
            const active = activeFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(option.value)}
                className={`sd-compact shrink-0 min-h-[36px] inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                    : 'bg-[var(--brand-surface)] text-[var(--brand-text)] border-[var(--brand-border)] hover:border-[var(--brand-primary)]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      )}
    </search>
  );
}
