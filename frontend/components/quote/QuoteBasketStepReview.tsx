'use client';

import Link from 'next/link';
import { QUOTE_PRICING_DISCLOSURES } from '@servicedunia/contracts';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { Button } from '@/components/ui/Button';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBasketList } from './QuoteBasketList';
import { QuoteUnlistedSection } from './QuoteUnlistedSection';

interface QuoteBasketStepReviewProps {
  items: QuoteBasketItem[];
  totalQuantity: number;
  defaultUnlistedOpen?: boolean;
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
  onClearBasket: () => void;
  onAddUnlisted: (entry: {
    productName: string;
    variantModel?: string | null;
    unit: string;
    requestedSpecs?: string | null;
    quantity: number;
  }) => void;
  onContinue: () => void;
}

/** Step 1 of Quote Cart: review hardware items, add optional unlisted requests, then continue. */
export function QuoteBasketStepReview({
  items, totalQuantity, defaultUnlistedOpen = false,
  onUpdateQty, onRemoveItem, onClearBasket, onAddUnlisted, onContinue,
}: QuoteBasketStepReviewProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--brand-border)] pb-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--brand-text)]">
            Quote Cart ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
          </h1>
          <p className="text-xs text-[var(--brand-muted)]">Step 1 of 2 · Review items</p>
        </div>
        {items.length > 0 && (
          <button type="button" onClick={onClearBasket} className="sd-compact text-xs font-semibold text-[var(--brand-error)] hover:underline">
            Clear all
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <StateBanner
          tone="empty"
          message="Your quote cart is empty. Browse products or add a custom hardware request."
          action={<Link href="/quote?view=all" className="sd-compact inline-flex min-h-[38px] items-center rounded-lg bg-[var(--brand-primary)] px-4 text-xs font-semibold text-white">Browse Products</Link>}
        />
      ) : (
        <QuoteBasketList items={items} onUpdateQty={onUpdateQty} onRemoveItem={onRemoveItem} />
      )}

      <QuoteUnlistedSection defaultOpen={defaultUnlistedOpen} onAdd={onAddUnlisted} />

      {items.length > 0 && (
        <>
          <p className="text-xs text-[var(--brand-muted)] leading-relaxed">{QUOTE_PRICING_DISCLOSURES.BASKET}</p>
          <div className="hidden md:flex items-center justify-end gap-2 pt-1">
            <Link href="/quote?view=all" className="sd-compact inline-flex min-h-[42px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-4 text-xs sm:text-sm font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]">
              Add More Items
            </Link>
            <Button type="button" variant="primary" onClick={onContinue}>
              Continue &rarr;
            </Button>
          </div>
          <MobileActionBar ariaLabel="Continue to quotation details">
            <Button type="button" variant="primary" className="w-full" onClick={onContinue}>
              Continue ({totalQuantity}) &rarr;
            </Button>
          </MobileActionBar>
        </>
      )}
    </div>
  );
}
