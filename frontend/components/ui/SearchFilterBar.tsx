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

  return (
    <search className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center gap-2 w-full sm:max-w-md focus-within:border-[var(--brand-primary)]">
        <label htmlFor={inputId} className="visually-hidden">
          {searchLabel}
        </label>
        <input
          id={inputId}
          type="search"
          placeholder={placeholder}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          className="w-full bg-transparent border-none py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => onQueryChange('')}
            aria-label="Clear search"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2 py-1"
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {sortOptions && sortOptions.length > 0 && onSortChange && (
          <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs">
            <label htmlFor={sortId} className="text-slate-600 font-semibold whitespace-nowrap">Sort:</label>
            <select
              id={sortId}
              aria-label="Sort field"
              value={activeSort || sortOptions[0]?.value || ''}
              onChange={(e) => onSortChange(e.target.value, sortOrder)}
              className="bg-transparent font-semibold text-slate-800 py-1 focus:outline-none"
            >
              {sortOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onSortChange(activeSort || sortOptions[0]?.value || '', sortOrder === 'asc' ? 'desc' : 'asc')}
              aria-label={`Sort direction: ${sortOrder === 'asc' ? 'ascending' : 'descending'}`}
              className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
            >
              {sortOrder === 'asc' ? '↑ Asc' : '↓ Desc'}
            </button>
          </div>
        )}

        {filters && filters.length > 0 && onFilterChange && (
          <div className="flex flex-wrap gap-1.5 bg-white border border-slate-200 rounded-lg p-1" role="group" aria-label="Filter items">
            {filters.map((option) => {
              const active = activeFilter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onFilterChange(option.value)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-[var(--brand-primary)] text-white'
                      : 'text-slate-700 hover:text-[var(--brand-primary)] hover:bg-slate-100'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </search>
  );
}
