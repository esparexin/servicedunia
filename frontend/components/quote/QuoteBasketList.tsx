'use client';

import type { QuoteBasketItem } from '@/hooks/useQuoteBasket';
import { Button } from '@/components/ui/Button';

interface QuoteBasketListProps {
  items: QuoteBasketItem[];
  onUpdateQty: (id: string, qty: number) => void;
  onRemoveItem: (id: string) => void;
}

export function QuoteBasketList({ items, onUpdateQty, onRemoveItem }: QuoteBasketListProps) {
  return (
    <ul className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-lg max-h-56 overflow-y-auto px-3">
      {items.map((item) => (
        <li key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-[var(--brand-text)] truncate">{item.productName}</p>
            <p className="text-[11px] text-[var(--brand-muted)] truncate">
              {[item.variantModel, item.sku, item.itemType === 'unlisted' ? 'Unlisted item' : null]
                .filter(Boolean)
                .join(' · ') || item.unit}
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="number"
              aria-label={`Quantity for ${item.productName}`}
              min={1}
              max={999}
              value={item.quantity}
              onChange={(e) => onUpdateQty(item.id, Number(e.target.value))}
              className="w-14 h-8 border border-[var(--brand-border)] rounded px-1.5 text-center text-xs"
            />
            <Button type="button" size="sm" variant="ghost" onClick={() => onRemoveItem(item.id)}>
              Remove
            </Button>
          </div>
        </li>
      ))}
    </ul>
  );
}
