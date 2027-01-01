'use client';

import { useState } from 'react';
import type { PublicQuoteProductDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';

interface QuoteProductCardProps {
  product: PublicQuoteProductDto;
  inBasketQty: number;
  onAddToBasket: (variantId: string | null) => void;
  onViewDetails: () => void;
}

export function QuoteProductCard({
  product,
  inBasketQty,
  onAddToBasket,
  onViewDetails,
}: QuoteProductCardProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(product.variants[0]?.id || '');
  const [imgFailed, setImgFailed] = useState(false);
  const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0] || null;

  return (
    <article className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl overflow-hidden flex flex-col justify-between transition-colors hover:border-[var(--brand-primary)]/50">
      <div>
        <button
          type="button"
          onClick={onViewDetails}
          className="w-full aspect-[4/3] bg-[var(--brand-surface-subtle)] border-b border-[var(--brand-border-subtle)] flex items-center justify-center overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-[var(--brand-focus)]"
        >
          {primaryImage && !imgFailed ? (
            <img
              src={primaryImage.url}
              alt={primaryImage.altText || product.name}
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-contain p-3"
            />
          ) : (
            <span className="text-xs font-medium text-[var(--brand-muted)]">No product image</span>
          )}
        </button>

        <div className="p-3.5 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-primary)]">
            {product.brand?.name || product.categories[0]?.name || 'Hardware'}
          </div>
          <h3 className="text-sm font-bold text-[var(--brand-text)] leading-snug line-clamp-2">
            <button type="button" onClick={onViewDetails} className="text-left hover:text-[var(--brand-primary)]">
              {product.name}
            </button>
          </h3>
          {(product.model || product.mpn) && (
            <p className="text-xs text-[var(--brand-muted)] truncate">
              {product.model ? `Model: ${product.model}` : `MPN: ${product.mpn}`}
            </p>
          )}
        </div>
      </div>

      <div className="px-3.5 pb-3.5 pt-1 space-y-2">
        {product.variants.length > 1 && (
          <label className="block">
            <span className="visually-hidden">Select variant for {product.name}</span>
            <select
              name={`variant-${product.id}`}
              value={selectedVariantId}
              onChange={(e) => setSelectedVariantId(e.target.value)}
              className="sd-compact sd-select w-full h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-medium text-[var(--brand-text)]"
            >
              {product.variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {[v.model, v.sku].filter(Boolean).join(' · ') || 'Standard option'}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="primary"
            className="flex-1"
            onClick={() => onAddToBasket(selectedVariantId || product.variants[0]?.id || null)}
          >
            {inBasketQty > 0 ? `Add More (${inBasketQty})` : 'Add to Quote'}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onViewDetails}>
            Specs
          </Button>
        </div>
      </div>
    </article>
  );
}
