'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatProductSpecifications, type PublicQuoteProductDto, type PublicQuoteRecommendationItem } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { fetchQuoteProductBySlug, fetchQuoteProductRecommendations } from '@/lib/quote-api';
import { Button } from '@/components/ui/Button';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { QuoteProductGallery } from './QuoteProductGallery';

export function QuoteProductDetailView({ slug }: { slug: string }) {
  const basket = useQuoteBasket();
  const [product, setProduct] = useState<PublicQuoteProductDto | null>(null);
  const [recs, setRecs] = useState<PublicQuoteRecommendationItem[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [descExpanded, setDescExpanded] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [error, setError] = useState('');
  const [loadedSlug, setLoadedSlug] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([fetchQuoteProductBySlug(slug, controller.signal), fetchQuoteProductRecommendations(slug, controller.signal).catch(() => [])])
      .then(([prod, items]) => {
        if (controller.signal.aborted) return;
        setProduct(prod);
        setSelectedVariantId(prod.variants[0]?.id || '');
        setRecs(items);
        setError('');
        setLoadedSlug(slug);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product details.');
        setLoadedSlug(slug);
      });
    return () => controller.abort();
  }, [slug]);

  const addItem = (target: PublicQuoteProductDto, variantId: string | null, qty: number) => {
    const variant = variantId ? target.variants.find((v) => v.id === variantId) || null : null;
    const primaryImage = target.images.find((img) => img.isPrimary) || target.images[0] || null;
    basket.addCatalogueItem({
      productId: target.id, variantId: variant?.id || null, productName: target.name, productSlug: target.slug,
      variantModel: variant?.model || target.model || null, sku: variant?.sku || null, unit: target.unit || 'piece',
      imageUrl: primaryImage?.url || null, quantity: qty,
    });
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  if (loadedSlug !== slug) return <div className="mx-auto max-w-5xl px-4 py-6"><SkeletonPanel variant="detail" label="Loading product details" /></div>;
  if (error || !product) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 space-y-4">
        <Link href="/quote" className="sd-compact inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"><ArrowLeftIcon /> Back to Catalogue</Link>
        <ErrorView message={error || 'Product not found.'} />
      </div>
    );
  }

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0] || null;
  const specRows = formatProductSpecifications(product.specifications);
  const longDesc = (product.description?.length || 0) > 260;

  return (
    <div className="mx-auto max-w-5xl px-3 py-4 pb-24 sm:px-6 sm:py-6 md:pb-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/quote" className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]"><ArrowLeftIcon /> Catalogue</Link>
        <Link href="/quote/basket" className="sd-compact inline-flex min-h-[38px] items-center rounded-lg bg-[var(--brand-accent)] px-3.5 text-xs font-semibold text-white hover:bg-[var(--brand-accent-hover)]">Quote Basket ({basket.totalQuantity})</Link>
      </div>

      <BreadcrumbNav items={[{ label: 'Home', href: '/' }, { label: 'Get Quote', href: '/quote' }, ...(product.categories[0] ? [{ label: product.categories[0].name, href: `/quote?category=${product.categories[0].slug}` }] : []), { label: product.name }]} />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-5"><QuoteProductGallery productName={product.name} images={product.images} /></div>

        <div className="md:col-span-7 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--brand-primary)]">{[product.brand?.name, ...product.categories.map((c) => c.name)].filter(Boolean).join(' · ')}</p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--brand-text)]">{product.name}</h1>
            {(activeVariant?.model || product.model || activeVariant?.sku || product.mpn) && <p className="font-mono text-xs text-[var(--brand-muted)]">{[activeVariant?.model || product.model, activeVariant?.sku || product.mpn].filter(Boolean).join(' · ')}</p>}
          </div>

          {product.description && (
            <div className="text-sm text-[var(--brand-text)] leading-relaxed border-t border-[var(--brand-border-subtle)] pt-3">
              <p className="break-words">{longDesc && !descExpanded ? `${product.description.slice(0, 260).trimEnd()}…` : product.description}</p>
              {longDesc && <button type="button" aria-expanded={descExpanded} onClick={() => setDescExpanded((v) => !v)} className="sd-compact mt-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline">{descExpanded ? 'Show less' : 'Read more'}</button>}
            </div>
          )}

          {product.variants.length > 0 && (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[var(--brand-text)]">Option</span>
              {product.variants.length <= 8 ? (
                <div className="flex flex-wrap gap-2" role="group" aria-label="Product options">
                  {product.variants.map((v) => {
                    const active = v.id === (activeVariant?.id || '');
                    return (
                      <button key={v.id} type="button" aria-pressed={active} onClick={() => setSelectedVariantId(v.id)} className={`sd-compact min-h-[40px] rounded-lg border px-3 py-1.5 text-left text-xs font-semibold ${active ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]' : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)]'}`}>
                        <span className="block">{v.model || v.sku || 'Standard'}</span>
                        {v.sku && v.model && <span className="block font-mono text-[10px] font-normal text-[var(--brand-muted)]">{v.sku}</span>}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <select aria-label="Option" value={selectedVariantId} onChange={(e) => setSelectedVariantId(e.target.value)} className="sd-compact sd-select w-full h-10 bg-white border border-[var(--brand-border)] rounded-lg px-3 text-sm">
                  {product.variants.map((v) => <option key={v.id} value={v.id}>{[v.model, v.sku].filter(Boolean).join(' · ') || 'Standard'}</option>)}
                </select>
              )}
            </div>
          )}

          <div className="hidden md:flex items-center gap-3 pt-1">
            <div role="group" aria-label={`Quantity (${product.unit})`} className="flex items-center rounded-lg border border-[var(--brand-border-strong)] bg-white">
              <button type="button" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="sd-compact h-10 w-10 flex items-center justify-center">-</button>
              <span aria-live="polite" className="tabular-nums w-10 text-center text-sm font-semibold">{quantity}</span>
              <button type="button" onClick={() => setQuantity((q) => Math.min(999, q + 1))} aria-label="Increase quantity" className="sd-compact h-10 w-10 flex items-center justify-center">+</button>
            </div>
            <Button type="button" variant="primary" onClick={() => addItem(product, activeVariant?.id || null, quantity)}>{addedFeedback ? 'Added to Basket' : 'Add to Quote Basket'}</Button>
          </div>
        </div>
      </div>

      {specRows.length > 0 && (
        <section className="border-t border-[var(--brand-border)] pt-4 space-y-2.5"><h2 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Specifications</h2><dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm">{specRows.map((row) => <div key={row.key} className="flex justify-between gap-2 py-1.5 border-b border-[var(--brand-border-subtle)]"><dt className="text-[var(--brand-muted)]">{row.label}</dt><dd className="font-semibold text-right text-[var(--brand-text)]">{row.value}</dd></div>)}</dl></section>
      )}

      {recs.length > 0 && (
        <section className="border-t border-[var(--brand-border)] pt-4 space-y-2"><h2 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Recommended Items</h2><ul className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-xl bg-white px-3">{recs.map((rec) => <li key={rec.product.id} className="py-2.5 flex items-center justify-between gap-2 text-xs"><Link href={`/quote/${rec.product.slug}`} className="min-w-0 flex-1 hover:text-[var(--brand-primary)]"><p className="font-semibold truncate">{rec.product.name}</p><p className="text-[11px] text-[var(--brand-muted)]">{rec.relationshipType.replaceAll('_', ' ')}</p></Link><Button type="button" size="sm" variant="ghost" onClick={() => addItem(rec.product, rec.product.variants[0]?.id || null, 1)}>+ Add</Button></li>)}</ul></section>
      )}

      <MobileActionBar ariaLabel="Add product to quote">
        <div role="group" aria-label="Quantity" className="flex shrink-0 items-center rounded-lg border border-[var(--brand-border-strong)] bg-white">
          <button type="button" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="sd-compact h-10 w-10 flex items-center justify-center">-</button>
          <span className="tabular-nums w-8 text-center text-sm font-semibold">{quantity}</span>
          <button type="button" onClick={() => setQuantity((q) => Math.min(999, q + 1))} aria-label="Increase quantity" className="sd-compact h-10 w-10 flex items-center justify-center">+</button>
        </div>
        <Button type="button" variant="primary" className="flex-1" onClick={() => addItem(product, activeVariant?.id || null, quantity)}>{addedFeedback ? 'Added to Basket' : 'Add to Quote'}</Button>
      </MobileActionBar>
    </div>
  );
}
