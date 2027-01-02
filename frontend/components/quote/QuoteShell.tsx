'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/lib/api';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { QuoteFooter } from './QuoteFooter';
import { QuoteHeader } from './QuoteHeader';

export function QuoteShell({ settings, children }: { settings: SiteSettings; children: ReactNode }) {
  const pathname = usePathname() || '/quote';
  const isSearchPage = pathname.startsWith('/quote/search');
  const { totalQuantity, isMounted } = useQuoteBasket();
  const hasItems = isMounted && totalQuantity > 0;
  const mobileBottomPad = hasItems
    ? 'pb-[calc(6.75rem+env(safe-area-inset-bottom,0px))]'
    : 'pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))]';

  return (
    <div className="sd-quote-shell flex min-h-dvh flex-col bg-[var(--brand-bg)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {!isSearchPage && (
        <Suspense fallback={<div className="h-14 border-b border-[var(--brand-border)] bg-white" />}>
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
      {!isSearchPage && <QuoteFooter settings={settings} />}
    </div>
  );
}
