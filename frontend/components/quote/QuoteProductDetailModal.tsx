'use client';

import { useEffect, useState } from 'react';
import {
  formatProductSpecifications,
  type PublicQuoteProductDto,
  type PublicQuoteRecommendationItem,
} from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { fetchQuoteProductRecommendations } from '@/lib/quote-api';

interface QuoteProductDetailModalProps {
  product: PublicQuoteProductDto | null;
  onClose: () => void;
  onAddToBasket: (product: PublicQuoteProductDto, variantId: string | null, quantity: number) => void;
}

export function QuoteProductDetailModal({ product, onClose, onAddToBasket }: QuoteProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(() => product?.variants[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [imgFailed, setImgFailed] = useState(false);
  const [recs, setRecs] = useState<PublicQuoteRecommendationItem[]>([]);

  useEffect(() => {
    if (!product) return;
    const controller = new AbortController();
    fetchQuoteProductRecommendations(product.slug, controller.signal)
      .then((items) => !controller.signal.aborted && setRecs(items))
      .catch(() => setRecs([]));
    return () => controller.abort();
  }, [product]);

  if (!product) return null;
  const specRows = formatProductSpecifications(product.specifications);
  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0] || null;
  const primaryImage = product.images.find((i) => i.isPrimary) || product.images[0] || null;

  return (
    <ModalDialog open={Boolean(product)} onClose={onClose} title={product.name} maxWidthClass="max-w-2xl">
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
          <div className="sm:col-span-5 aspect-square bg-[var(--brand-surface-subtle)] border border-[var(--brand-border)] rounded-lg flex items-center justify-center overflow-hidden">
            {primaryImage && !imgFailed ? (
              <img src={primaryImage.url} alt={primaryImage.altText || product.name} onError={() => setImgFailed(true)} className="w-full h-full object-contain p-3" />
            ) : (
              <span className="text-xs text-[var(--brand-muted)]">No product photo</span>
            )}
          </div>
          <div className="sm:col-span-7 space-y-2.5 text-sm">
            <div className="text-xs font-semibold text-[var(--brand-primary)]">
              {[product.brand?.name, ...product.categories.map((c) => c.name)].filter(Boolean).join(' · ')}
            </div>
            {(activeVariant?.model || product.model || activeVariant?.sku || product.mpn) && (
              <p className="text-xs text-[var(--brand-muted)]">
                {[activeVariant?.model || product.model, activeVariant?.sku || product.mpn].filter(Boolean).join(' · ')}
              </p>
            )}
            {product.description && <p className="text-xs sm:text-sm text-[var(--brand-text)] leading-relaxed">{product.description}</p>}
            {product.variants.length > 0 && (
              <div className="space-y-1">
                <label htmlFor="detail-variant" className="block text-xs font-semibold text-[var(--brand-text)]">Variant</label>
                <select
                  id="detail-variant"
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  className="sd-compact sd-select w-full h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-medium"
                >
                  {product.variants.map((v) => (
                    <option key={v.id} value={v.id}>{[v.model, v.sku].filter(Boolean).join(' · ') || 'Standard'}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-end gap-2 pt-1">
              <div className="w-24">
                <label htmlFor="detail-qty" className="block text-xs font-semibold text-[var(--brand-text)] mb-1">Qty ({product.unit})</label>
                <input id="detail-qty" type="number" min={1} max={999} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))} className="w-full h-9 border border-[var(--brand-border)] rounded-lg px-2.5 text-sm" />
              </div>
              <Button type="button" size="sm" variant="primary" onClick={() => { onAddToBasket(product, activeVariant?.id || null, quantity); onClose(); }}>
                Add to Quote Basket
              </Button>
            </div>
          </div>
        </div>

        {specRows.length > 0 && (
          <div className="border-t border-[var(--brand-border)] pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)] mb-2">Specifications</h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
              {specRows.map((row) => (
                <div key={row.key} className="flex justify-between gap-2 py-1 border-b border-[var(--brand-border-subtle)]">
                  <dt className="font-medium text-[var(--brand-muted)]">{row.label}</dt>
                  <dd className="font-semibold text-[var(--brand-text)] text-right">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {recs.length > 0 && (
          <div className="border-t border-[var(--brand-border)] pt-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)] mb-2">Recommended Items</h3>
            <ul className="divide-y divide-[var(--brand-border-subtle)]">
              {recs.map((rec) => (
                <li key={rec.product.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--brand-text)] truncate">{rec.product.name}</p>
                    <p className="text-[11px] text-[var(--brand-muted)]">{rec.relationshipType.replaceAll('_', ' ')}</p>
                  </div>
                  <Button type="button" size="sm" variant="ghost" onClick={() => onAddToBasket(rec.product, rec.product.variants[0]?.id || null, 1)}>+ Add</Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </ModalDialog>
  );
}
