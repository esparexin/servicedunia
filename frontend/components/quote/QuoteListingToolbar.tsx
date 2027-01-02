'use client';

import { PUBLIC_QUOTE_SORT_OPTIONS, type QuoteProductSort } from '@servicedunia/contracts';
import { FilterIcon, SortArrowsIcon } from '@/components/ui/Icons';
import { QuoteSearchInput } from './QuoteSearchInput';

interface QuoteListingToolbarProps {
  query: string;
  onQueryChange: (next: string) => void;
  sort: QuoteProductSort;
  onSortChange: (next: QuoteProductSort) => void;
  hasFiltersAvailable: boolean;
  sidebarOpen: boolean;
  activeFilterCount: number;
  shownCount: number;
  totalCount: number;
  loading: boolean;
  onOpenMobileFilters: () => void;
  onOpenDesktopSidebar: () => void;
}

/** SmartQuote listing toolbar: compact Filter+Sort on mobile (Header already holds search), inline search+sort on desktop. */
export function QuoteListingToolbar({
  query, onQueryChange, sort, onSortChange, hasFiltersAvailable,
  sidebarOpen, activeFilterCount, shownCount, totalCount, loading,
  onOpenMobileFilters, onOpenDesktopSidebar,
}: QuoteListingToolbarProps) {
  const currentSortLabel = PUBLIC_QUOTE_SORT_OPTIONS.find((opt) => opt.value === sort)?.label ?? 'Sort';

  const sortSelect = (
    <div className="sd-compact relative inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--brand-border)] bg-white px-3 text-xs sm:text-sm font-medium text-[var(--brand-text)] focus-within:border-[var(--brand-primary)]">
      <SortArrowsIcon className="h-3.5 w-3.5 shrink-0 text-[var(--brand-muted)]" />
      <span className="truncate">{currentSortLabel}</span>
      <select
        aria-label="Sort products"
        value={sort}
        onChange={(e) => onSortChange(e.target.value as QuoteProductSort)}
        className="sd-compact absolute inset-0 h-full w-full cursor-pointer opacity-0"
      >
        {PUBLIC_QUOTE_SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );

  const filterBtn = (onClick: () => void, cls: string) => (
    <button
      type="button"
      onClick={onClick}
      className={`sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-medium transition-colors ${
        activeFilterCount > 0
          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
          : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]'
      } ${cls}`}
    >
      <FilterIcon className="w-3.5 h-3.5 shrink-0" />
      <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
    </button>
  );

  return (
    <>
      <div className="flex items-center justify-between gap-2 md:hidden">
        {hasFiltersAvailable ? filterBtn(onOpenMobileFilters, '') : <span />}
        {sortSelect}
      </div>

      <div className="hidden md:flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {hasFiltersAvailable && filterBtn(onOpenMobileFilters, 'lg:hidden')}
          {hasFiltersAvailable && !sidebarOpen && filterBtn(onOpenDesktopSidebar, 'hidden lg:inline-flex')}
          <QuoteSearchInput value={query} onChange={onQueryChange} className="min-w-0 max-w-xl flex-1" />
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span role="status" className="hidden lg:inline text-xs font-medium text-[var(--brand-muted)] tabular-nums">
            {loading ? 'Updating products...' : `${shownCount} of ${totalCount} ${totalCount === 1 ? 'product' : 'products'}`}
          </span>
          {sortSelect}
        </div>
      </div>
    </>
  );
}
