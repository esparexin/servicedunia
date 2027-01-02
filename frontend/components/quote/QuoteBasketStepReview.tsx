'use client';

import Link from 'next/link';
import type { PublicQuoteProductDto } from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { Button } from '@/components/ui/Button';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBasketList } from './QuoteBasketList';
import { QuoteCompatibilityNotice } from './QuoteCompatibilityNotice';
import { QuoteUnlistedSection } from './QuoteUnlistedSection';

interface QuoteBasketStepReviewProps {
  items: QuoteBasketItem[];
  totalQuantity: number;
  isMounted?: boolean;
  defaultUnlistedOpen?: boolean;
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onAddProduct?: (product: PublicQuoteProductDto, variantId: string | null, qty: number) => void;
  onAddUnlisted: (entry: {
    productName: string;
    variantModel?: string | null;
    unit: string;
    requestedSpecs?: string | null;
    quantity: number;
  }) => void;
  onContinue: () => void;
}

/** Step 1 of Quote Cart: compact item review, optional unlisted request, and Continue / Add More Items actions. */
export function QuoteBasketStepReview({
  items, totalQuantity, isMounted = true, defaultUnlistedOpen = false,
  onUpdateQty, onRemoveItem, onAddProduct, onAddUnlisted, onContinue,
}: QuoteBasketStepReviewProps) {
  return (
    <div className="space-y-3">
      <div className="border-b border-[var(--brand-border)] pb-2">
        <h1 className="text-base sm:text-xl font-bold tracking-tight text-[var(--brand-text)] leading-tight">
          {isMounted ? `Quote Cart (${totalQuantity} ${totalQuantity === 1 ? 'item' : 'items'})` : 'Quote Cart'}
        </h1>
        <p className="text-[11px] leading-tight text-[var(--brand-muted)]">Step 1 of 2 · Review items</p>
      </div>

      {!isMounted ? (
        <SkeletonPanel variant="table" label="Restoring quote cart" />
      ) : items.length === 0 ? (
        <StateBanner
          tone="empty"
          message="Your quote cart is empty. Browse products or add a custom hardware request."
          action={<Link href="/quote?view=all" className="sd-compact inline-flex min-h-[38px] items-center rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white">Browse Products</Link>}
        />
      ) : (
        <>
          <QuoteBasketList items={items} onUpdateQty={onUpdateQty} onRemoveItem={onRemoveItem} />
          <QuoteCompatibilityNotice items={items} onAddProduct={onAddProduct} />
        </>
      )}

      {isMounted && <QuoteUnlistedSection defaultOpen={defaultUnlistedOpen} onAdd={onAddUnlisted} />}

      {isMounted && items.length > 0 && (
        <>
          <div className="hidden md:flex items-center justify-end gap-2 pt-1">
            <Link href="/quote?view=all" className="sd-compact inline-flex min-h-[42px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-4 text-xs sm:text-sm font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]">
              Add More Items
            </Link>
            <Button type="button" variant="primary" onClick={onContinue}>
              Continue &rarr;
            </Button>
          </div>
          <MobileActionBar ariaLabel="Quote cart actions">
            <Link
              href="/quote?view=all"
              className="sd-compact inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[var(--brand-border-strong)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] whitespace-nowrap hover:border-[var(--brand-primary)]"
            >
              Add More Items
            </Link>
            <Button type="button" variant="primary" className="flex-1" onClick={onContinue}>
              Continue ({totalQuantity}) &rarr;
            </Button>
          </MobileActionBar>
        </>
      )}
    </div>
  );
}
