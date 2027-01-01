'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

export interface FilterOption {
  label: string;
  value: string;
}

export interface SearchFilterBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  placeholder?: string;
  searchLabel?: string;
  collapsibleSearch?: boolean;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (value: string) => void;
  filterVariant?: 'pills' | 'select';
  sortOptions?: FilterOption[];
  activeSort?: string;
  sortOrder?: 'asc' | 'desc';
  onSortChange?: (sortBy: string, sortOrder?: 'asc' | 'desc') => void;
  trailingAction?: ReactNode;
}

const CTRL_CLS =
  'sd-compact h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg text-xs font-semibold text-[var(--brand-text)]';
const SEARCH_ICON = (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="11" cy="11" r="7" strokeWidth={2} />
    <path d="M20 20l-3.5-3.5" strokeWidth={2} strokeLinecap="round" />
  </svg>
);

/** Semantic `<search>` bar with single-row desktop layout, expandable search, filters, and sort. */
export function SearchFilterBar({
  query, onQueryChange, placeholder = 'Search...', searchLabel = 'Search items',
  collapsibleSearch = false, filters, activeFilter, onFilterChange, filterVariant = 'pills',
  sortOptions, activeSort, sortOrder = 'desc', onSortChange, trailingAction,
}: SearchFilterBarProps) {
  const inputId = useId();
  const sortId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchOpen, setSearchOpen] = useState(Boolean(query));
  const showInput = !collapsibleSearch || searchOpen || Boolean(query);
  const hasFilters = Boolean(filters?.length && onFilterChange);
  const hasSort = Boolean(sortOptions?.length && onSortChange);

  useEffect(() => {
    if (collapsibleSearch && searchOpen) inputRef.current?.focus({ preventScroll: true });
  }, [collapsibleSearch, searchOpen]);

  const handleClearOrClose = () => (query ? onQueryChange('') : collapsibleSearch && setSearchOpen(false));

  return (
    <search className="space-y-2">
      <div className="flex flex-wrap md:flex-nowrap items-center gap-2 text-xs">
        {showInput ? (
          <div
            className={[
              'bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 h-9 flex items-center gap-2 w-full md:w-auto md:flex-1 min-w-0',
              'focus-within:border-[var(--brand-primary)] has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-[var(--brand-focus)]/25 transition-colors',
            ].join(' ')}
          >
            <span className="text-[var(--brand-muted)] shrink-0">{SEARCH_ICON}</span>
            <label htmlFor={inputId} className="visually-hidden">{searchLabel}</label>
            <input
              ref={inputRef} id={inputId} type="search" placeholder={placeholder} value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              className="flex-1 min-w-0 bg-transparent border-none py-1 text-base sm:text-xs text-[var(--brand-text)] placeholder:text-[var(--brand-muted)]/80 focus:outline-none focus-visible:outline-none"
            />
            {(query || collapsibleSearch) && (
              <button
                type="button" onClick={handleClearOrClose} aria-label={query ? 'Clear search' : 'Close search'}
                className="sd-compact shrink-0 w-7 h-7 -mr-1 inline-flex items-center justify-center text-[var(--brand-muted)] hover:text-[var(--brand-text)] rounded-md cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        ) : (
          <button
            type="button" aria-expanded={false} aria-label={searchLabel} onClick={() => setSearchOpen(true)}
            className={`${CTRL_CLS} w-9 shrink-0 inline-flex items-center justify-center hover:border-[var(--brand-primary)] cursor-pointer`}
          >
            {SEARCH_ICON}
          </button>
        )}

        <div className="flex flex-wrap items-center gap-1.5 flex-1 md:flex-none justify-between md:justify-end min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {hasFilters && filterVariant === 'select' && (
              <select
                aria-label="Filter by status" value={activeFilter} onChange={(e) => onFilterChange?.(e.target.value)}
                className={`${CTRL_CLS} sd-select min-w-0 max-w-full px-2.5`}
              >
                {filters?.map((opt) => <option key={opt.value} value={opt.value}>Status: {opt.label}</option>)}
              </select>
            )}

            {hasSort && (
              <>
                <label htmlFor={sortId} className="visually-hidden">Sort by</label>
                <select
                  id={sortId} aria-label="Sort by" value={activeSort || sortOptions?.[0]?.value || ''}
                  onChange={(e) => onSortChange?.(e.target.value, sortOrder)}
                  className={`${CTRL_CLS} sd-select min-w-0 max-w-full px-2.5`}
                >
                  {sortOptions?.map((opt) => <option key={opt.value} value={opt.value}>Sort: {opt.label}</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => onSortChange?.(activeSort || sortOptions?.[0]?.value || '', sortOrder === 'asc' ? 'desc' : 'asc')}
                  aria-label={`Sort direction: ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
                  className={`${CTRL_CLS} shrink-0 inline-flex items-center gap-1 px-2.5 hover:bg-[var(--brand-surface-subtle)] whitespace-nowrap cursor-pointer`}
                >
                  <svg className={`w-3.5 h-3.5 shrink-0 transition-transform ${sortOrder === 'asc' ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14m0 0l-5-5m5 5l5-5" />
                  </svg>
                  <span>{sortOrder === 'asc' ? 'Asc' : 'Desc'}</span>
                </button>
              </>
            )}
          </div>
          {trailingAction && <div className="shrink-0">{trailingAction}</div>}
        </div>
      </div>

      {hasFilters && filterVariant === 'pills' && (
        <div className="sd-pill-track py-0.5" role="group" aria-label="Filter items">
          {filters?.map((opt) => (
            <button
              key={opt.value} type="button" aria-pressed={activeFilter === opt.value} onClick={() => onFilterChange?.(opt.value)}
              className={`sd-compact shrink-0 min-h-[36px] inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap border cursor-pointer transition-colors ${
                activeFilter === opt.value
                  ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]'
                  : 'bg-[var(--brand-surface)] text-[var(--brand-text)] border-[var(--brand-border)] hover:border-[var(--brand-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </search>
  );
}
