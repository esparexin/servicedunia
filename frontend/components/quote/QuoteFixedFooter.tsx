'use client';

import Link from 'next/link';
import { CartIcon, DocumentIcon, HomeIcon, PlusIcon } from '@/components/ui/Icons';
import { useMobileKeyboardOpen } from '@/components/ui/MobileActionBar';

interface QuoteFixedFooterProps {
  variant: 'storefront' | 'history';
  totalQuantity: number;
  isMounted: boolean;
}

/** Contextual fixed CTA footer for Quote workflows with keyboard avoidance and safe-area padding. */
export function QuoteFixedFooter({ variant, totalQuantity, isMounted }: QuoteFixedFooterProps) {
  const keyboardOpen = useMobileKeyboardOpen(true);
  if (keyboardOpen) return null;

  const hasItems = isMounted && totalQuantity > 0;
  const barCls =
    'fixed inset-x-0 bottom-0 z-30 border-t border-[var(--brand-border)] bg-white/95 backdrop-blur pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] print:hidden';

  if (variant === 'storefront' && hasItems) {
    return (
      <div role="region" aria-label="Quote cart summary" className={barCls}>
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary-light)] text-[var(--brand-primary)]">
              <CartIcon className="w-4 h-4 shrink-0" />
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-[var(--brand-text)] truncate tabular-nums">
                {totalQuantity} {totalQuantity === 1 ? 'item' : 'items'} in Quote Cart
              </p>
              <p className="hidden sm:block text-[11px] text-[var(--brand-muted)]">
                Prices confirmed on official quotation
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/quote/history"
              className="hidden sm:inline-flex sd-compact min-h-[40px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
            >
              My Quotes
            </Link>
            <Link
              href="/quote/basket"
              className="sd-compact inline-flex min-h-[42px] items-center justify-center rounded-lg bg-[var(--brand-primary)] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[var(--brand-primary-hover)]"
            >
              View Quote Cart &rarr;
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <nav aria-label="Quote quick actions" className={`${barCls} md:hidden`}>
      <div className="mx-auto grid max-w-xl grid-cols-3 gap-1.5 text-[11px] font-semibold">
        <Link href="/" className="sd-compact flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg text-[var(--brand-muted)] hover:text-[var(--brand-primary)]">
          <HomeIcon className="w-4 h-4 shrink-0" />
          <span>Home</span>
        </Link>
        {variant === 'history' ? (
          <Link href="/quote?view=all" className="sd-compact flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg text-[var(--brand-primary)]">
            <CartIcon className="w-4 h-4 shrink-0" />
            <span>Browse Store</span>
          </Link>
        ) : (
          <Link href="/quote/basket?unlisted=1#unlisted" className="sd-compact flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg text-[var(--brand-text)] hover:text-[var(--brand-primary)]">
            <PlusIcon className="w-4 h-4 shrink-0" />
            <span>Unlisted Item</span>
          </Link>
        )}
        <Link href={hasItems ? '/quote/basket' : '/quote/history'} className="sd-compact flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg text-[var(--brand-primary)]">
          {hasItems ? <CartIcon className="w-4 h-4 shrink-0" /> : <DocumentIcon className="w-4 h-4 shrink-0" />}
          <span>{hasItems ? `Cart (${totalQuantity})` : 'My Quotes'}</span>
        </Link>
      </div>
    </nav>
  );
}
