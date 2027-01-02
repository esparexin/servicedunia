'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/lib/api';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { QuoteFixedFooter } from './QuoteFixedFooter';
import { QuoteFooter } from './QuoteFooter';
import { QuoteHeader } from './QuoteHeader';

export function QuoteShell({ settings, children }: { settings: SiteSettings; children: ReactNode }) {
  const pathname = usePathname() || '/quote';
  const isSearchPage = pathname.startsWith('/quote/search');
  const showFixedFooter =
    pathname === '/quote' || pathname.startsWith('/quote/category/') || pathname === '/quote/history';
  const { totalQuantity, isMounted } = useQuoteBasket();
  const mobileBottomPad = showFixedFooter
    ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))]'
    : 'pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]';

  return (
    <div className="sd-quote-shell flex min-h-dvh flex-col bg-[var(--brand-bg)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {!isSearchPage && (
        <Suspense fallback={<div className="h-16 border-b border-[var(--brand-border)] bg-white" />}>
          <QuoteHeader settings={settings} />
        </Suspense>
      )}
      <main
        id="main-content"
        tabIndex={-1}
        className={`flex-1 focus:outline-none ${isSearchPage ? '' : `${mobileBottomPad} md:pb-8`}`}
      >
        {children}
      </main>
      {showFixedFooter && <QuoteFixedFooter totalQuantity={totalQuantity} isMounted={isMounted} />}
      {!isSearchPage && <QuoteFooter settings={settings} />}
    </div>
  );
}
