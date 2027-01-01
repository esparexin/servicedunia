'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CartIcon, HomeIcon } from '@/components/ui/Icons';

export function QuoteHeader({ settings }: { settings?: SiteSettings }) {
  const pathname = usePathname() || '/quote';
  const searchParams = useSearchParams();
  const biz = resolveBusinessSettings(settings);
  const { totalQuantity, isMounted } = useQuoteBasket();

  const isListingQuery = Boolean(
    searchParams.get('view') || searchParams.get('category') || searchParams.get('brand') || searchParams.get('q') || searchParams.get('specs'),
  );
  const isCatalogHome = pathname === '/quote' && !isListingQuery;
  const isProducts = (pathname === '/quote' && isListingQuery) || (pathname.startsWith('/quote/') && !pathname.startsWith('/quote/basket') && !pathname.startsWith('/quote/history'));
  const isHistory = pathname.startsWith('/quote/history');
  const isBasket = pathname.startsWith('/quote/basket');

  const navCls = (active: boolean) =>
    `sd-compact inline-flex min-h-[40px] items-center border-b-2 px-1.5 text-xs sm:text-sm whitespace-nowrap transition-colors ${
      active
        ? 'border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]'
        : 'border-transparent font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white">
      <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <Link href="/quote" onClick={() => {}} className="flex shrink-0 items-center gap-2 min-w-0" aria-label={`${biz.brandName} Quote Store`}>
            <BrandLogo settings={settings} variant="header" size="sm" alt={`${biz.brandName} Hardware Quote Store`} />
          </Link>

          <Link
            href="/"
            className="sd-compact inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] px-2.5 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
          >
            <HomeIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Home</span>
          </Link>

          <nav aria-label="Quote navigation" className="hidden md:flex items-center gap-4">
            <Link href="/quote" aria-current={isCatalogHome ? 'page' : undefined} className={navCls(isCatalogHome)}>
              Store
            </Link>
            <Link href="/quote?view=all" aria-current={isProducts ? 'page' : undefined} className={navCls(isProducts)}>
              Products
            </Link>
            <Link href="/quote/history" aria-current={isHistory ? 'page' : undefined} className={navCls(isHistory)}>
              My Quotes
            </Link>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/quote/history"
            className={`md:hidden sd-compact inline-flex min-h-[36px] items-center rounded-lg px-2 text-xs font-semibold ${
              isHistory ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)]' : 'text-[var(--brand-muted)]'
            }`}
          >
            My Quotes
          </Link>

          <Link
            href="/quote/basket"
            aria-label={isMounted && totalQuantity > 0 ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'}
            aria-current={isBasket ? 'page' : undefined}
            className={`sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isBasket
                ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                : 'border-[var(--brand-border-strong)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]'
            }`}
          >
            <CartIcon className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Quote Cart</span>
            {isMounted && totalQuantity > 0 && (
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[11px] font-bold text-white tabular-nums">
                {totalQuantity}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  );
}
