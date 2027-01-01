'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CartIcon, DocumentIcon, GridIcon, HomeIcon } from '@/components/ui/Icons';
import { useMobileKeyboardOpen } from '@/components/ui/MobileActionBar';

interface QuoteFixedFooterProps {
  variant: 'storefront' | 'history';
  isListing?: boolean;
  totalQuantity: number;
  isMounted: boolean;
}

/**
 * Contextual fixed Cart CTA (mobile bar above 4-tab nav; desktop bottom-right floating pill)
 * paired with mobile 4-tab bottom navigation (`Home | Products | Quote Cart | My Quotes`).
 */
export function QuoteFixedFooter({ variant, isListing = false, totalQuantity, isMounted }: QuoteFixedFooterProps) {
  const pathname = usePathname() || '/quote';
  const keyboardOpen = useMobileKeyboardOpen(true);
  if (keyboardOpen) return null;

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
    <>
      {variant === 'storefront' && hasItems && (
        <>
          <div
            role="region"
            aria-label="Quote cart summary"
            className="md:hidden fixed inset-x-0 bottom-[calc(3.4rem+env(safe-area-inset-bottom,0px))] z-30 border-t border-[var(--brand-border)] bg-[var(--brand-primary)] px-3.5 py-2 text-white shadow-[0_-2px_10px_rgba(15,23,42,0.08)] print:hidden"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold tabular-nums">
                {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in Quote Cart
              </span>
              <Link href="/quote/basket" className="sd-compact inline-flex min-h-[32px] shrink-0 items-center rounded-lg bg-white px-3 text-xs font-semibold text-[var(--brand-primary)]">
                View Cart &rarr;
              </Link>
            </div>
          </div>

          <div
            role="region"
            aria-label="Quote cart quick access"
            className="hidden md:flex fixed bottom-5 right-6 z-30 items-center gap-3 rounded-2xl border border-[var(--brand-border)] bg-white/95 px-4 py-2.5 shadow-lg backdrop-blur print:hidden"
          >
            <span className="text-xs font-semibold text-[var(--brand-text)] tabular-nums">
              {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in Cart
            </span>
            <Link href="/quote/basket" className="sd-compact inline-flex min-h-[36px] items-center rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--brand-primary-hover)]">
              View Quote Cart &rarr;
            </Link>
          </div>
        </>
      )}

      <nav
        aria-label="Storefront navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--brand-border)] bg-white pb-[env(safe-area-inset-bottom,0px)] print:hidden"
      >
        <div className="grid grid-cols-4">
          <Link href="/quote" aria-current={isStoreActive ? 'page' : undefined} className={tabCls(isStoreActive)}>
            <HomeIcon className="h-5 w-5 shrink-0" />
            <span className="truncate">Home</span>
          </Link>
          <Link href="/quote?view=all" aria-current={isProductsActive ? 'page' : undefined} className={tabCls(isProductsActive)}>
            <GridIcon className="h-5 w-5 shrink-0" />
            <span className="truncate">Products</span>
          </Link>
          <Link href="/quote/basket" aria-current={isBasketActive ? 'page' : undefined} aria-label={hasItems ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'} className={tabCls(isBasketActive)}>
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
          <Link href="/quote/history" aria-current={isHistoryActive ? 'page' : undefined} className={tabCls(isHistoryActive)}>
            <DocumentIcon className="h-5 w-5 shrink-0" />
            <span className="truncate">My Quotes</span>
          </Link>
        </div>
      </nav>
    </>
  );
}
