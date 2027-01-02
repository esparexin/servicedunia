'use client';

import { useId, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { NAVIGATION_CONFIG, parseQuoteCatalogueRouteState, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { getMobileFiltersOpen, subscribeMobileFiltersOpen } from '@/lib/quote-catalogue-state';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { useQuoteHeaderSearch } from '@/hooks/useQuoteHeaderSearch';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CartIcon, SearchIcon } from '@/components/ui/Icons';
import { QuoteSearchInput } from './QuoteSearchInput';

export function QuoteHeader({ settings }: { settings?: SiteSettings }) {
  const pathname = usePathname() || '/quote';
  const searchParams = useSearchParams();
  const searchRegionId = useId();
  const biz = resolveBusinessSettings(settings);
  const { totalQuantity, isMounted } = useQuoteBasket();
  const {
    isOpen, query, hasActiveQuery, containerRef, inputRef, triggerRef,
    openSearch, closeSearch, setQuery, clearQuery, submitSearch, handleKeyDown, openMobileSearch,
  } = useQuoteHeaderSearch();
  const filtersOpen = useSyncExternalStore(subscribeMobileFiltersOpen, getMobileFiltersOpen, () => false);

  const isListingQuery = parseQuoteCatalogueRouteState(new URLSearchParams(searchParams.toString())).isListing;
  const isCatalogHome = pathname === '/quote' && !isListingQuery;
  const isProducts =
    (pathname === '/quote' && isListingQuery) ||
    (pathname.startsWith('/quote/') && !pathname.startsWith('/quote/basket') && !pathname.startsWith('/quote/history'));
  const isHistory = pathname.startsWith('/quote/history');
  const isBasket = pathname.startsWith('/quote/basket');

  const isItemActive = (href: string) => (href === '/quote' ? isCatalogHome : href === '/quote?view=all' ? isProducts : isHistory);
  const searchBtnLabel = hasActiveQuery ? `Search products (active: ${query})` : 'Search products';
  const navCls = (active: boolean) =>
    `sd-compact inline-flex min-h-[40px] items-center rounded-md border-b-2 px-2.5 text-sm whitespace-nowrap transition-colors ${
      active
        ? 'border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]'
        : 'border-transparent font-medium text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]'
    }`;

  return (
    <header
      className={`${filtersOpen ? 'hidden md:block ' : ''}sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/90 print:hidden`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center min-w-0" aria-label={`Return to ${biz.brandName} Home`}>
          <BrandLogo settings={settings} variant="header" size="sm" alt={biz.brandName} />
        </Link>

        <div className="hidden md:flex flex-1 items-center justify-end gap-2 lg:gap-3 min-w-0">
          {isOpen ? (
            <div ref={containerRef} id={searchRegionId} className="sd-header-search-enter w-full max-w-md lg:max-w-lg min-w-0">
              <QuoteSearchInput
                inputRef={inputRef}
                value={query}
                onChange={setQuery}
                onClear={clearQuery}
                onClose={() => closeSearch(true)}
                onSubmit={submitSearch}
                onKeyDown={handleKeyDown}
                compact
                className="w-full"
              />
            </div>
          ) : (
            <>
              <nav aria-label="Quote navigation" className="flex items-center gap-1 lg:gap-2 min-w-0">
                {NAVIGATION_CONFIG.quoteNav.map((item) => {
                  const active = isItemActive(item.href);
                  return (
                    <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined} className={navCls(active)}>
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
              <button
                ref={triggerRef}
                type="button"
                onClick={openSearch}
                aria-expanded={false}
                aria-controls={searchRegionId}
                aria-label={searchBtnLabel}
                title="Search products"
                className={`sd-compact relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                  hasActiveQuery
                    ? 'border-[var(--brand-primary)]/40 bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                    : 'border-transparent text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-primary)]'
                }`}
              >
                <SearchIcon className="w-4 h-4 shrink-0" />
                {hasActiveQuery && <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[var(--brand-primary)]" />}
              </button>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={openMobileSearch}
            aria-label={searchBtnLabel}
            className={`md:hidden relative flex h-11 w-11 items-center justify-center rounded-lg transition-colors ${
              hasActiveQuery ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)]' : 'text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)]'
            }`}
          >
            <SearchIcon className="w-5 h-5 shrink-0" />
            {hasActiveQuery && <span aria-hidden="true" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--brand-primary)]" />}
          </button>

          <Link
            href="/quote/basket"
            aria-label={isMounted && totalQuantity > 0 ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'}
            aria-current={isBasket ? 'page' : undefined}
            className={`inline-flex min-h-[44px] md:min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isBasket
                ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                : 'text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-primary)]'
            }`}
          >
            <span className="relative inline-flex shrink-0">
              <CartIcon className="w-5 h-5 md:w-4 md:h-4 shrink-0" />
              {isMounted && totalQuantity > 0 && (
                <span className="md:hidden tabular-nums absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[10px] font-semibold text-white">
                  {totalQuantity}
                </span>
              )}
            </span>
            <span className="hidden md:inline">Quote Cart</span>
            {isMounted && totalQuantity > 0 && (
              <span className="hidden md:inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1.5 text-xs font-semibold text-white tabular-nums">
                {totalQuantity}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
