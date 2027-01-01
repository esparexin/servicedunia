'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { PUBLIC_QUOTE_SORT_OPTIONS, type PublicQuoteProductDto, type QuoteProductSort } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { useQuoteCatalogue } from '@/hooks/useQuoteCatalogue';
import { Button } from '@/components/ui/Button';
import { ErrorView } from '@/components/ui/ErrorView';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteEnquiryBasketModal } from './QuoteEnquiryBasketModal';
import { QuoteFacetPanel } from './QuoteFacetPanel';
import { QuoteProductCard } from './QuoteProductCard';
import { QuoteProductDetailModal } from './QuoteProductDetailModal';
import { QuoteUnlistedItemModal } from './QuoteUnlistedItemModal';

export function QuoteStorefrontView() {
  const cat = useQuoteCatalogue();
  const basket = useQuoteBasket();
  const [detailProduct, setDetailProduct] = useState<PublicQuoteProductDto | null>(null);
  const [basketOpen, setBasketOpen] = useState(false);
  const [unlistedOpen, setUnlistedOpen] = useState(false);
  const catSelectId = useId();
  const brandSelectId = useId();

  const basketQtyForProduct = (productId: string) =>
    basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

  const addProduct = (product: PublicQuoteProductDto, variantId: string | null, quantity = 1) => {
    const variant = variantId ? product.variants.find((v) => v.id === variantId) || null : null;
    basket.addCatalogueItem({
      productId: product.id,
      variantId: variant?.id || null,
      productName: product.name,
      productSlug: product.slug,
      variantModel: variant?.model || product.model || null,
      sku: variant?.sku || null,
      unit: product.unit || 'piece',
      quantity,
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--brand-border)] pb-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--brand-text)]">Request a Product Quotation</h1>
          <p className="text-xs sm:text-sm text-[var(--brand-muted)] mt-0.5">
            Select hardware items or add custom requirements to receive an official itemized quotation.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/quote/history" className="sd-compact min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--brand-border)] bg-white text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)] inline-flex items-center">
            My Quotes
          </Link>
          <Button type="button" size="sm" variant="outline" onClick={() => setUnlistedOpen(true)}>+ Unlisted Item</Button>
          <Button type="button" size="sm" variant="accent" onClick={() => setBasketOpen(true)}>Quote Basket ({basket.totalQuantity})</Button>
        </div>
      </div>

      <SearchFilterBar
        query={cat.search}
        onQueryChange={cat.setSearch}
        searchLabel="Search hardware catalogue"
        placeholder="Search cameras, NVR, model, MPN, or SKU..."
        sortOptions={PUBLIC_QUOTE_SORT_OPTIONS.map((o) => ({ label: o.label, value: o.value }))}
        activeSort={cat.sort}
        showSortDirection={false}
        onSortChange={(nextSort) => cat.setSort(nextSort as QuoteProductSort)}
        trailingAction={
          <div className="flex flex-wrap items-center gap-1.5">
            {cat.categories.length > 0 && (
              <select id={catSelectId} name="categorySlug" aria-label="Filter by category" value={cat.categorySlug} onChange={(e) => cat.setCategorySlug(e.target.value)} className="sd-compact sd-select h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]">
                <option value="">All Categories</option>
                {cat.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
              </select>
            )}
            {cat.brands.length > 0 && (
              <select id={brandSelectId} name="brandSlug" aria-label="Filter by brand" value={cat.brandSlug} onChange={(e) => cat.setBrandSlug(e.target.value)} className="sd-compact sd-select h-9 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-text)]">
                <option value="">All Brands</option>
                {cat.brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
              </select>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {cat.facets.length > 0 && (
          <div className="lg:col-span-3">
            <QuoteFacetPanel facets={cat.facets} activeSpecs={cat.specFilters} onToggleSpec={cat.toggleSpec} onClearAll={cat.resetFilters} />
          </div>
        )}
        <div className={cat.facets.length > 0 ? 'lg:col-span-9 space-y-4' : 'lg:col-span-12 space-y-4'}>
          {cat.loading ? (
            <SkeletonPanel variant="cards" label="Loading quote catalogue" />
          ) : cat.error ? (
            <ErrorView message={cat.error} onRetry={cat.reload} />
          ) : cat.products.length === 0 ? (
            <StateBanner
              tone="empty"
              message="No published catalogue products match your current filters."
              action={<Button type="button" size="sm" variant="primary" onClick={() => setUnlistedOpen(true)}>Request Unlisted Item</Button>}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {cat.products.map((product) => (
                <QuoteProductCard
                  key={product.id}
                  product={product}
                  inBasketQty={basketQtyForProduct(product.id)}
                  onAddToBasket={(variantId) => addProduct(product, variantId, 1)}
                  onViewDetails={() => setDetailProduct(product)}
                />
              ))}
            </div>
          )}

          {cat.total > cat.pageSize && (
            <PaginationBar page={cat.page} pages={cat.pages} limit={cat.pageSize} total={cat.total} itemLabel="products" onPageChange={cat.setPage} />
          )}
        </div>
      </div>

      <QuoteProductDetailModal
        key={detailProduct?.id || 'none'}
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToBasket={addProduct}
      />
      <QuoteUnlistedItemModal open={unlistedOpen} onClose={() => setUnlistedOpen(false)} onAdd={basket.addUnlistedItem} />
      <QuoteEnquiryBasketModal open={basketOpen} onClose={() => setBasketOpen(false)} items={basket.items} onUpdateQty={basket.updateQuantity} onRemoveItem={basket.removeItem} onClear={basket.clearBasket} />
    </div>
  );
}
