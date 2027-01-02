'use client';

import { Suspense, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { NAVIGATION_CONFIG, parseQuoteCatalogueRouteState } from '@servicedunia/contracts';
import { getMobileFiltersOpen, subscribeMobileFiltersOpen } from '@/lib/quote-catalogue-state';
import { CartIcon, DocumentIcon, GridIcon, HomeIcon } from '@/components/ui/Icons';
import { useMobileKeyboardOpen } from '@/components/ui/MobileActionBar';

interface QuoteFixedFooterProps {
  totalQuantity: number;
  isMounted: boolean;
}

function QuoteFixedFooterNav({
  pathname,
  isListing,
  totalQuantity,
  isMounted,
}: {
  pathname: string;
  isListing: boolean;
  totalQuantity: number;
  isMounted: boolean;
}) {
  const hasItems = isMounted && totalQuantity > 0;
  const isStoreActive = pathname === '/quote' && !isListing;
  const isProductsActive = pathname === '/quote' && isListing;
  const isBasketActive = pathname.startsWith('/quote/basket');
  const isHistoryActive = pathname.startsWith('/quote/history');

  const tabCls = (active: boolean) =>
    `sd-compact relative flex min-h-[54px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-center text-[11px] leading-tight transition-colors ${
      active ? 'font-semibold text-[var(--brand-primary)]' : 'font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)]'
    }`;

  return (
    <nav
      aria-label="Storefront navigation"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--brand-border)] bg-white pb-[env(safe-area-inset-bottom,0px)] print:hidden"
    >
      <div className="grid grid-cols-4">
        <Link href={NAVIGATION_CONFIG.quoteNav[0].href} aria-current={isStoreActive ? 'page' : undefined} className={tabCls(isStoreActive)}>
          <HomeIcon className="h-5 w-5 shrink-0" />
          <span className="truncate">{NAVIGATION_CONFIG.quoteNav[0].label}</span>
        </Link>
        <Link href={NAVIGATION_CONFIG.quoteNav[1].href} aria-current={isProductsActive ? 'page' : undefined} className={tabCls(isProductsActive)}>
          <GridIcon className="h-5 w-5 shrink-0" />
          <span className="truncate">{NAVIGATION_CONFIG.quoteNav[1].label}</span>
        </Link>
        <Link
          href="/quote/basket"
          aria-current={isBasketActive ? 'page' : undefined}
          aria-label={hasItems ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'}
          className={tabCls(isBasketActive)}
        >
          <span className="relative inline-flex shrink-0">
            <CartIcon className="h-5 w-5" />
            {hasItems && (
              <span className="tabular-nums absolute -right-2.5 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[10px] font-bold text-white">
                {totalQuantity}
              </span>
            )}
          </span>
          <span className="truncate">Quote Cart</span>
        </Link>
        <Link href={NAVIGATION_CONFIG.quoteNav[2].href} aria-current={isHistoryActive ? 'page' : undefined} className={tabCls(isHistoryActive)}>
          <DocumentIcon className="h-5 w-5 shrink-0" />
          <span>{NAVIGATION_CONFIG.quoteNav[2].label}</span>
        </Link>
      </div>
    </nav>
  );
}

function QuoteFixedFooterSynced({ pathname, totalQuantity, isMounted }: { pathname: string; totalQuantity: number; isMounted: boolean }) {
  const searchParams = useSearchParams();
  const isListing =
    pathname.startsWith('/quote/category/') ||
    (pathname === '/quote' && parseQuoteCatalogueRouteState(new URLSearchParams(searchParams.toString())).isListing);
  return <QuoteFixedFooterNav pathname={pathname} isListing={isListing} totalQuantity={totalQuantity} isMounted={isMounted} />;
}

/** Persistent mobile 4-tab bottom navigation owned by QuoteShell (Catalogue | Products | Quote Cart | Quotation History). */
export function QuoteFixedFooter({ totalQuantity, isMounted }: QuoteFixedFooterProps) {
  const pathname = usePathname() || '/quote';
  const keyboardOpen = useMobileKeyboardOpen(true);
  const filtersOpen = useSyncExternalStore(subscribeMobileFiltersOpen, getMobileFiltersOpen, () => false);
  if (keyboardOpen || filtersOpen) return null;

  return (
    <Suspense fallback={<QuoteFixedFooterNav pathname={pathname} isListing={false} totalQuantity={totalQuantity} isMounted={isMounted} />}>
      <QuoteFixedFooterSynced pathname={pathname} totalQuantity={totalQuantity} isMounted={isMounted} />
    </Suspense>
  );
}
