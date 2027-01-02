'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { QUOTE_PRICING_DISCLOSURES, formatProductSpecifications } from '@servicedunia/contracts';
import { usePullDownBack } from '@/hooks/usePullDownBack';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { fetchQuoteProductBySlug, fetchQuoteProductRecommendations, fetchQuoteProducts } from '@/lib/quote-api';
import { markQuoteRestoreScroll, type QuoteProductPageData } from '@/lib/quote-catalogue-state';
import { Button } from '@/components/ui/Button';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { QuoteProductCctvLinks } from './QuoteProductCctvLinks';
import { QuoteProductGallery } from './QuoteProductGallery';
import { QuoteProductRelationsSection, partitionQuoteRecommendations } from './QuoteProductRelationsSection';

function QuantityControl({ unit, cartQty, onDecrease, onIncrease, compact = false }: { unit: string; cartQty: number; onDecrease: () => void; onIncrease: () => void; compact?: boolean }) {
  return (
    <div role="group" aria-label={`Required Quantity (${unit})`} className="flex shrink-0 items-center rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]">
      <button type="button" onClick={onDecrease} aria-label="Decrease required quantity" className="sd-compact h-11 w-11 flex items-center justify-center font-bold hover:bg-[var(--brand-primary)]/15">-</button>
      <span aria-live="polite" className={`tabular-nums text-center text-sm font-semibold ${compact ? 'w-8' : 'w-12'}`}>{cartQty}</span>
      <button type="button" onClick={onIncrease} aria-label="Increase required quantity" className="sd-compact h-11 w-11 flex items-center justify-center font-bold hover:bg-[var(--brand-primary)]/15">+</button>
    </div>
  );
}

export function QuoteProductDetailView({ slug, initialData }: { slug: string; initialData?: QuoteProductPageData }) {
  const router = useRouter();
  const basket = useQuoteBasket();
  const containerRef = useRef<HTMLDivElement>(null);
  const hasInitial = Boolean(initialData?.product && initialData.product.slug === slug);
  const [product, setProduct] = useState(() => (hasInitial ? initialData!.product : null));
  const [recs, setRecs] = useState(() => (hasInitial ? initialData!.recommendations : []));
  const [categoryPeers, setCategoryPeers] = useState(() => (hasInitial ? initialData!.categoryPeers : []));
  const [selectedVariantId, setSelectedVariantId] = useState(() => (hasInitial ? initialData!.product?.variants[0]?.id || '' : ''));
  const [descExpanded, setDescExpanded] = useState(false);
  const [error, setError] = useState('');
  const [loadedSlug, setLoadedSlug] = useState(() => (hasInitial ? slug : ''));

  useEffect(() => {
    if (hasInitial) return undefined;
    const c = new AbortController();
    Promise.all([fetchQuoteProductBySlug(slug, c.signal), fetchQuoteProductRecommendations(slug, c.signal).catch(() => [])])
      .then(async ([prod, items]) => {
        if (c.signal.aborted) return;
        const primaryCatSlug = prod.categories[0]?.slug;
        const peers = primaryCatSlug ? await fetchQuoteProducts({ categorySlug: primaryCatSlug, limit: 8 }, c.signal).then((r) => r.items).catch(() => []) : [];
        if (c.signal.aborted) return;
        setProduct(prod); setSelectedVariantId(prod.variants[0]?.id || ''); setRecs(items); setCategoryPeers(peers); setError(''); setLoadedSlug(slug);
      })
      .catch((err: unknown) => {
        if (c.signal.aborted) return;
        setError(err instanceof Error ? err.message : 'Unable to load product details.'); setLoadedSlug(slug);
      });
    return () => c.abort();
  }, [hasInitial, slug]);

  const handleBackToListing = useCallback(() => { router.push(markQuoteRestoreScroll()); }, [router]);
  usePullDownBack(containerRef, handleBackToListing, loadedSlug === slug && !error && Boolean(product));

  const { recommendedProducts, relatedProducts } = useMemo(() => partitionQuoteRecommendations(product, recs, categoryPeers), [product, recs, categoryPeers]);
  const getBasketQty = (productId: string) => basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

  if (loadedSlug !== slug) return <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8"><SkeletonPanel variant="detail" label="Loading product details" /></div>;
  if (error || !product) return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8 space-y-4">
      <button type="button" onClick={handleBackToListing} className="sd-compact inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"><ArrowLeftIcon /> Back to Products</button>
      <ErrorView message={error || 'Product not found.'} />
    </div>
  );

  const activeVariant = product.variants.find((v) => v.id === selectedVariantId) || product.variants[0] || null;
  const activeVariantKey = activeVariant?.id || null;
  const cartQty = basket.items.find((i) => i.itemType === 'catalogue' && i.productId === product.id && (i.variantId || null) === activeVariantKey)?.quantity || 0;
  const specRows = formatProductSpecifications(product.specifications);
  const longDesc = (product.description?.length || 0) > 220;
  const handleInc = () => (cartQty === 0 ? basket.addProduct(product, activeVariantKey, 1) : basket.setCatalogueItemQuantity(product.id, activeVariantKey, cartQty + 1));
  const handleDec = () => cartQty > 0 && basket.setCatalogueItemQuantity(product.id, activeVariantKey, cartQty - 1);
  const handleRequestQuote = () => { if (cartQty === 0) basket.addProduct(product, activeVariantKey, 1); router.push('/quote/basket'); };

  return (
    <div ref={containerRef} className="mx-auto max-w-7xl overscroll-y-contain px-3 py-4 pb-8 sm:px-6 sm:py-6 lg:px-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={handleBackToListing} className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-primary)]"><ArrowLeftIcon /> Back to Products</button>
        <div className="hidden md:block"><BreadcrumbNav items={[{ label: 'Catalogue', href: '/quote' }, ...(product.categories[0] ? [{ label: product.categories[0].name, href: `/quote?category=${product.categories[0].slug}` }] : []), { label: product.name }]} /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        <div className="lg:col-span-6 lg:sticky lg:top-20"><QuoteProductGallery productName={product.name} images={product.images} /></div>
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[var(--brand-primary)]">{[product.brand?.name, ...product.categories.map((c) => c.name)].filter(Boolean).join(' · ')}</p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--brand-text)]">{product.name}</h1>
            <p className="font-mono text-xs text-[var(--brand-muted)]">{[activeVariant?.model || product.model, activeVariant?.sku || product.mpn, `Unit: ${product.unit}`].filter(Boolean).join(' · ')}</p>
          </div>
          {product.description && (
            <div className="text-sm text-[var(--brand-muted)] leading-relaxed border-t border-[var(--brand-border)] pt-3">
              <p className="break-words">{longDesc && !descExpanded ? `${product.description.slice(0, 220).trimEnd()}…` : product.description}</p>
              {longDesc && <button type="button" aria-expanded={descExpanded} onClick={() => setDescExpanded((v) => !v)} className="sd-compact mt-1 text-xs font-semibold text-[var(--brand-primary)] hover:underline">{descExpanded ? 'Show less' : 'Read more'}</button>}
            </div>
          )}
          {product.variants.length > 0 && (
            <div className="space-y-1.5 border-t border-[var(--brand-border)] pt-3">
              <span className="block text-xs font-semibold text-[var(--brand-text)]">Option</span>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Product options">
                {product.variants.map((v) => {
                  const active = v.id === (activeVariant?.id || '');
                  const cls = active ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]' : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)]';
                  return (
                    <button key={v.id} type="button" aria-pressed={active} onClick={() => setSelectedVariantId(v.id)} className={`sd-compact min-h-[42px] rounded-lg border px-3 py-1.5 text-left text-xs font-semibold ${cls}`}>
                      <span className="block">{v.model || v.sku || 'Standard'}</span>
                      {v.sku && v.model && <span className="block font-mono text-[10px] font-normal text-[var(--brand-muted)]">{v.sku}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {specRows.length > 0 && (
            <section className="border-t border-[var(--brand-border)] pt-3 space-y-2">
              <h2 className="text-xs font-bold text-[var(--brand-muted)]">Specifications</h2>
              <dl className="divide-y divide-[var(--brand-border-subtle)] border-t border-[var(--brand-border-subtle)] text-xs sm:text-sm">
                {specRows.map((row) => <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-2"><dt className="text-[var(--brand-muted)]">{row.label}</dt><dd className="font-semibold text-[var(--brand-text)]">{row.value}</dd></div>)}
              </dl>
            </section>
          )}
          <details className="border-t border-[var(--brand-border)] pt-2.5 text-xs text-[var(--brand-muted)]">
            <summary className="cursor-pointer font-medium text-[var(--brand-text)] select-none">Quotation request only — does not confirm a purchase. <span className="text-[var(--brand-primary)] underline">Details</span></summary>
            <p className="mt-1.5 leading-relaxed">{QUOTE_PRICING_DISCLOSURES.PRIMARY}</p>
          </details>
          <div className="hidden md:flex items-center gap-3 pt-1">
            {cartQty > 0 ? <QuantityControl unit={product.unit} cartQty={cartQty} onDecrease={handleDec} onIncrease={handleInc} /> : <Button type="button" variant="outline" onClick={handleInc}>+ Add to Quote Cart</Button>}
            <Button type="button" variant="primary" className="flex-1" onClick={handleRequestQuote}>{cartQty > 0 ? 'View Quote Cart →' : 'Request Quotation'}</Button>
          </div>
        </div>
      </div>

      <QuoteProductCctvLinks product={product} />
      <QuoteProductRelationsSection headingId="quote-recommended-heading" title="Recommended Products" products={recommendedProducts} getBasketQty={getBasketQty} onAddProduct={basket.addProduct} onSetBasketQty={basket.setCatalogueItemQuantity} />
      <QuoteProductRelationsSection headingId="quote-related-heading" title="Related Products" products={relatedProducts} getBasketQty={getBasketQty} onAddProduct={basket.addProduct} onSetBasketQty={basket.setCatalogueItemQuantity} />
      <MobileActionBar ariaLabel="Product quotation actions" hideOnKeyboard={false}>
        {cartQty > 0 ? <QuantityControl compact unit={product.unit} cartQty={cartQty} onDecrease={handleDec} onIncrease={handleInc} /> : <Button type="button" variant="outline" size="sm" onClick={handleInc}>+ Add to Quote Cart</Button>}
        <Button type="button" variant="primary" className="flex-1" onClick={handleRequestQuote}>{cartQty > 0 ? 'View Quote Cart →' : 'Request Quotation'}</Button>
      </MobileActionBar>
    </div>
  );
}
