'use client';

import Link from 'next/link';
import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { TrashIcon } from '@/components/ui/Icons';
import { QuoteProductThumb } from './QuoteProductThumb';

interface QuoteBasketListProps {
  items: QuoteBasketItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
}

/** Compact full-width SmartQuote cart rows with slim inline steppers and readable titles. */
export function QuoteBasketList({ items, onUpdateQty, onRemoveItem }: QuoteBasketListProps) {
  return (
    <ul className="divide-y divide-[var(--brand-border-subtle)] rounded-xl border border-[var(--brand-border)] bg-white px-3 sm:px-4">
      {items.map((item) => {
        const distinctModel =
          item.variantModel && !item.productName.toLowerCase().includes(item.variantModel.toLowerCase())
            ? item.variantModel
            : null;
        const meta = [item.itemType === 'unlisted' ? 'Custom request' : null, distinctModel, item.sku, item.unit]
          .filter(Boolean)
          .join(' · ');

        const info = (
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--brand-border)] bg-slate-50/75">
              <QuoteProductThumb src={item.imageUrl} alt={item.productName} className="h-full w-full object-contain p-1" iconClassName="h-4 w-4 text-slate-300" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 break-words text-[13px] font-semibold leading-snug text-[var(--brand-text)] sm:text-sm">
                {item.productName}
              </p>
              {meta && <p className="truncate text-[11px] leading-tight text-[var(--brand-muted)]">{meta}</p>}
              {item.requestedSpecs && <p className="line-clamp-1 text-[11px] leading-tight text-[var(--brand-muted)]">{item.requestedSpecs}</p>}
            </div>
          </div>
        );

        return (
          <li key={item.id} className="flex items-center justify-between gap-2 py-2.5 sm:gap-3">
            {item.itemType === 'catalogue' && item.productSlug ? (
              <Link href={`/quote/${item.productSlug}`} className="min-w-0 flex-1 hover:text-[var(--brand-primary)]">
                {info}
              </Link>
            ) : (
              <div className="min-w-0 flex-1">{info}</div>
            )}

            <div className="flex shrink-0 items-center gap-1">
              <div className="flex items-center rounded-md border border-[var(--brand-border)] bg-white" role="group" aria-label={`Required quantity for ${item.productName}`}>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, item.quantity - 1)}
                  aria-label={`Decrease required quantity for ${item.productName}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-md text-xs font-semibold hover:bg-[var(--brand-surface-subtle)] md:min-h-[32px] md:min-w-[32px]"
                >
                  -
                </button>
                <span className="tabular-nums w-6 text-center text-xs font-semibold text-[var(--brand-text)] select-none">
                  {item.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, item.quantity + 1)}
                  aria-label={`Increase required quantity for ${item.productName}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-xs font-semibold hover:bg-[var(--brand-surface-subtle)] md:min-h-[32px] md:min-w-[32px]"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`Remove ${item.productName} from Quote Cart`}
                title={`Remove ${item.productName}`}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[var(--brand-muted)] hover:bg-[var(--brand-error-bg)] hover:text-[var(--brand-error)] md:min-h-[32px] md:min-w-[32px]"
              >
                <TrashIcon className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
