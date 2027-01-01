'use client';

import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { TrashIcon } from '@/components/ui/Icons';
import { QuoteProductThumb } from './QuoteProductThumb';

interface QuoteBasketListProps {
  items: QuoteBasketItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
}

/** SmartQuote-style basket rows with 44px thumbnail, inline stepper, and accessible delete control. */
export function QuoteBasketList({ items, onUpdateQty, onRemoveItem }: QuoteBasketListProps) {
  return (
    <ul className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-xl max-h-60 overflow-y-auto px-3 bg-white">
      {items.map((item) => {
        const meta = [item.itemType === 'unlisted' ? 'Custom request' : null, item.variantModel, item.sku, item.unit]
          .filter(Boolean)
          .join(' · ');
        return (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 sm:flex-nowrap sm:gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)]">
                <QuoteProductThumb src={item.imageUrl} alt={item.productName} className="h-full w-full object-contain p-1" iconClassName="h-5 w-5 text-slate-300" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 break-words text-xs font-semibold leading-snug text-[var(--brand-text)] sm:text-sm">
                  {item.productName}
                </p>
                {meta && <p className="mt-0.5 truncate text-[11px] text-[var(--brand-muted)]">{meta}</p>}
                {item.requestedSpecs && <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--brand-muted)]">{item.requestedSpecs}</p>}
              </div>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-1">
              <div className="flex items-center rounded-lg border border-[var(--brand-border)] bg-white">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                  aria-label={`Decrease quantity for ${item.productName}`}
                  className="sd-compact flex min-h-[40px] min-w-[38px] items-center justify-center rounded-l-lg hover:bg-[var(--brand-surface-subtle)]"
                >
                  -
                </button>
                <span className="tabular-nums w-8 text-center text-xs font-semibold text-[var(--brand-text)] select-none sm:text-sm">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                  aria-label={`Increase quantity for ${item.productName}`}
                  className="sd-compact flex min-h-[40px] min-w-[38px] items-center justify-center rounded-r-lg hover:bg-[var(--brand-surface-subtle)]"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove ${item.productName} from basket`}
                title={`Remove ${item.productName}`}
                className="sd-compact flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-error-bg)] hover:text-[var(--brand-error)]"
              >
                <TrashIcon />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
