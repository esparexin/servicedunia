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
  const isProducts =
    (pathname === '/quote' && isListingQuery) ||
    (pathname.startsWith('/quote/') && !pathname.startsWith('/quote/basket') && !pathname.startsWith('/quote/history'));
  const isHistory = pathname.startsWith('/quote/history');
  const isBasket = pathname.startsWith('/quote/basket');

  const navCls = (active: boolean) =>
    `sd-compact inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm whitespace-nowrap transition-colors ${
      active
        ? 'border-[var(--brand-primary)] font-semibold text-[var(--brand-primary)]'
        : 'border-transparent font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white print:hidden">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <Link href="/quote" className="flex shrink-0 items-center min-w-0" aria-label={`${biz.brandName} Quote Store`}>
            <BrandLogo settings={settings} variant="header" size="sm" alt={`${biz.brandName} Quote Store`} />
          </Link>

          <nav aria-label="Quote navigation" className="hidden md:flex items-center gap-5">
            <Link href="/" className={navCls(false)}>
              Home
            </Link>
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
            href="/"
            aria-label={`Return to ${biz.brandName} Home`}
            className="md:hidden sd-compact inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-primary)]"
          >
            <HomeIcon className="w-4 h-4 shrink-0" />
            <span>Home</span>
          </Link>

          <Link
            href="/quote/basket"
            aria-label={isMounted && totalQuantity > 0 ? `Quote Cart (${totalQuantity} items)` : 'Quote Cart'}
            aria-current={isBasket ? 'page' : undefined}
            className={`sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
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
