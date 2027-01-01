'use client';

import { PUBLIC_QUOTE_SORT_OPTIONS, type QuoteProductSort } from '@servicedunia/contracts';
import { FilterIcon } from '@/components/ui/Icons';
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

/** SmartQuote-style e-commerce listing toolbar replacing admin-table SearchFilterBar. */
export function QuoteListingToolbar({
  query, onQueryChange, sort, onSortChange, hasFiltersAvailable,
  sidebarOpen, activeFilterCount, shownCount, totalCount, loading,
  onOpenMobileFilters, onOpenDesktopSidebar,
}: QuoteListingToolbarProps) {
  const sortSelect = (
    <select
      aria-label="Sort products"
      value={sort}
      onChange={(e) => onSortChange(e.target.value as QuoteProductSort)}
      className="sd-select min-h-[42px] rounded-xl border border-[var(--brand-border-strong)] bg-white px-3 text-base sm:text-sm font-medium text-[var(--brand-text)] focus:border-[var(--brand-primary)] focus:outline-none"
    >
      {PUBLIC_QUOTE_SORT_OPTIONS.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );

  const filterBtn = (onClick: () => void, cls: string) => (
    <button
      type="button"
      onClick={onClick}
      className={`sd-compact inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs sm:text-sm font-semibold transition-colors ${
        activeFilterCount > 0
          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
          : 'border-[var(--brand-border-strong)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]'
      } ${cls}`}
    >
      <FilterIcon className="w-4 h-4 shrink-0" />
      <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
    </button>
  );

  return (
    <div className="space-y-2.5">
      <div className="md:hidden space-y-2">
        <QuoteSearchInput value={query} onChange={onQueryChange} />
        <div className="flex items-center justify-between gap-2">
          {hasFiltersAvailable ? filterBtn(onOpenMobileFilters, '') : <span />}
          {sortSelect}
        </div>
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
    </div>
  );
}
