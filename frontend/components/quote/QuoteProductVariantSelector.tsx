'use client';

import type { PublicQuoteProductDto } from '@servicedunia/contracts';

interface QuoteProductVariantSelectorProps {
  variants: PublicQuoteProductDto['variants'];
  activeVariantId: string;
  onSelect: (variantId: string) => void;
}

/** Accessible option selector for multi-variant catalogue products. */
export function QuoteProductVariantSelector({
  variants,
  activeVariantId,
  onSelect,
}: QuoteProductVariantSelectorProps) {
  if (variants.length === 0) return null;

  return (
    <div className="space-y-1.5 border-t border-[var(--brand-border-subtle)] pt-2.5">
      <span className="block text-xs font-semibold text-[var(--brand-text)]">Option</span>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Product options">
        {variants.map((variant) => {
          const active = variant.id === activeVariantId;
          const toneCls = active
            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
            : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)]';
          return (
            <button
              key={variant.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(variant.id)}
              className={`sd-compact min-h-[42px] rounded-lg border px-3 py-1.5 text-left text-xs font-semibold ${toneCls}`}
            >
              <span className="block">{variant.model || variant.sku || 'Standard'}</span>
              {variant.sku && variant.model && (
                <span className="block font-mono text-[10px] font-normal text-[var(--brand-muted)]">
                  {variant.sku}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
