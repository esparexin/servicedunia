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

/** Mobile-only 4-tab fixed bottom navigation bar; desktop relies on top QuoteHeader cart CTA to avoid card overlap. */
export function QuoteFixedFooter({ variant: _variant, isListing = false, totalQuantity, isMounted }: QuoteFixedFooterProps) {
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
  );
}
