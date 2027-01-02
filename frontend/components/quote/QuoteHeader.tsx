'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { getMobileFiltersOpen, saveSearchReturnTarget, subscribeMobileFiltersOpen } from '@/lib/quote-catalogue-state';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CartIcon, SearchIcon } from '@/components/ui/Icons';

export function QuoteHeader({ settings }: { settings?: SiteSettings }) {
  const router = useRouter();
  const pathname = usePathname() || '/quote';
  const searchParams = useSearchParams();
  const biz = resolveBusinessSettings(settings);
  const { totalQuantity, isMounted } = useQuoteBasket();
  const filtersOpen = useSyncExternalStore(subscribeMobileFiltersOpen, getMobileFiltersOpen, () => false);

  const isListingQuery = Boolean(
    searchParams.get('view') || searchParams.get('category') || searchParams.get('brand') || searchParams.get('q') || searchParams.get('specs'),
  );
  const isCatalogHome = pathname === '/quote' && !isListingQuery;
  const isProducts =
    (pathname === '/quote' && isListingQuery) ||
    (pathname.startsWith('/quote/') && !pathname.startsWith('/quote/basket') && !pathname.startsWith('/quote/history'));
  const isHistory = pathname.startsWith('/quote/history');
  const isBasket = pathname.startsWith('/quote/basket');

  const navCls = (active: boolean) =>
    `sd-compact inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm whitespace-nowrap transition-colors ${
      active
        ? 'border-[var(--brand-primary)] font-medium text-[var(--brand-primary)]'
        : 'border-transparent font-normal text-[var(--brand-muted)] hover:text-[var(--brand-text)]'
    }`;

  const openMobileSearch = () => {
    const qs = searchParams.toString();
    saveSearchReturnTarget(qs ? `${pathname}?${qs}` : pathname, typeof window !== 'undefined' ? window.scrollY : 0);
    const curQ = searchParams.get('q')?.trim();
    router.push(curQ ? `/quote/search?q=${encodeURIComponent(curQ)}` : '/quote/search');
  };

  return (
    <header className={`${filtersOpen ? 'hidden md:block ' : ''}sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white print:hidden`}>
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link href="/" className="flex shrink-0 items-center min-w-0" aria-label={`Return to ${biz.brandName} Home`}>
            <BrandLogo settings={settings} variant="header" size="sm" alt={biz.brandName} />
          </Link>

          <nav aria-label="Quote navigation" className="hidden md:flex items-center gap-5">
            <Link href="/quote" aria-current={isCatalogHome ? 'page' : undefined} className={navCls(isCatalogHome)}>
              Catalogue
            </Link>
            <Link href="/quote?view=all" aria-current={isProducts ? 'page' : undefined} className={navCls(isProducts)}>
              Products
            </Link>
            <Link href="/quote/history" aria-current={isHistory ? 'page' : undefined} className={navCls(isHistory)}>
              Quotation History
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={openMobileSearch}
            aria-label="Search products"
            className="md:hidden flex h-11 w-11 items-center justify-center rounded-lg text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)]"
          >
            <SearchIcon className="w-5 h-5 shrink-0" />
          </button>

          <Link
            href="/quote/basket"
            aria-label={isMounted && totalQuantity > 0 ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'}
            aria-current={isBasket ? 'page' : undefined}
            className={`inline-flex min-h-[44px] md:min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors ${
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
