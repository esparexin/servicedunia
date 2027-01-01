'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PUBLIC_QUOTE_SORT_OPTIONS, type PublicQuoteProductDto, type QuoteProductSort } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { useQuoteCatalogue } from '@/hooks/useQuoteCatalogue';
import { Button } from '@/components/ui/Button';
import { ErrorView } from '@/components/ui/ErrorView';
import { FilterIcon } from '@/components/ui/Icons';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteActiveFiltersBar } from './QuoteActiveFiltersBar';
import { QuoteDiscoveryHome } from './QuoteDiscoveryHome';
import { QuoteFacetPanel } from './QuoteFacetPanel';
import { QuoteFilterDialog } from './QuoteFilterDialog';
import { QuoteFixedFooter } from './QuoteFixedFooter';
import { QuoteProductCard } from './QuoteProductCard';

export function QuoteStorefrontView() {
  const cat = useQuoteCatalogue();
  const basket = useQuoteBasket();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const hasFiltersAvailable = cat.categories.length > 1 || cat.brands.length > 0 || cat.facets.length > 0;
  const showDesktopSidebar = cat.isListing && hasFiltersAvailable && sidebarOpen;
  const activeFilterCount =
    (cat.categories.length > 1 && cat.categorySlug ? 1 : 0) +
    (cat.brandSlug ? 1 : 0) +
    Object.values(cat.specFilters).reduce((sum, list) => sum + list.length, 0);

  const basketQtyForProduct = (productId: string) =>
    basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

  const addProduct = (product: PublicQuoteProductDto, variantId: string | null, quantity = 1) => {
    const variant = variantId ? product.variants.find((v) => v.id === variantId) || null : null;
    const primaryImage = product.images.find((img) => img.isPrimary) || product.images[0] || null;
    basket.addCatalogueItem({
      productId: product.id, variantId: variant?.id || null, productName: product.name, productSlug: product.slug,
      variantModel: variant?.model || product.model || null, sku: variant?.sku || null, unit: product.unit || 'piece',
      imageUrl: primaryImage?.url || null, quantity,
    });
  };

  const catLabel = cat.categorySlug ? cat.categories.find((c) => c.slug === cat.categorySlug)?.name : undefined;
  const brandLabel = cat.brandSlug ? cat.brands.find((b) => b.slug === cat.brandSlug)?.name : undefined;
  const listingHeading = catLabel || (brandLabel ? `${brandLabel} Products` : cat.search.trim() ? `Results for "${cat.search.trim()}"` : 'All Products');

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-4">
      <div className="space-y-3 border-b border-[var(--brand-border)] pb-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          {cat.isListing ? (
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--brand-muted)]">
              <button type="button" onClick={cat.resetFilters} className="sd-compact font-semibold hover:text-[var(--brand-primary)] hover:underline">Quote Store</button>
              <span aria-hidden="true">/</span>
              <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-[var(--brand-text)] truncate">{listingHeading}</h1>
            </div>
          ) : (
            <div>
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-[var(--brand-text)]">Hardware &amp; CCTV Quote Store</h1>
              <p className="text-xs sm:text-sm text-[var(--brand-muted)]">Select products for an official itemized quotation</p>
            </div>
          )}
          {!cat.isListing && (
            <button type="button" onClick={() => cat.setViewAll(true)} className="sd-compact inline-flex min-h-[38px] items-center text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline">Browse All Products &rarr;</button>
          )}
        </div>

        <SearchFilterBar
          query={cat.search} onQueryChange={cat.setSearch} searchLabel="Search hardware catalogue"
          placeholder="Search cameras, NVR, PoE switches, model, MPN, or SKU..."
          sortOptions={cat.isListing ? PUBLIC_QUOTE_SORT_OPTIONS.map((o) => ({ label: o.label, value: o.value })) : undefined}
          activeSort={cat.sort} showSortDirection={false} onSortChange={(nextSort) => cat.setSort(nextSort as QuoteProductSort)}
          trailingAction={cat.isListing && hasFiltersAvailable ? (
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="outline" icon={<FilterIcon className="w-3.5 h-3.5 shrink-0" />} className="lg:hidden" onClick={() => setMobileFilterOpen(true)}>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</Button>
              {!sidebarOpen && <Button type="button" size="sm" variant="outline" icon={<FilterIcon className="w-3.5 h-3.5 shrink-0" />} className="hidden lg:inline-flex" onClick={() => setSidebarOpen(true)}>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</Button>}
              <span role="status" className="hidden lg:inline text-xs font-medium text-[var(--brand-muted)] tabular-nums">{cat.products.length} of {cat.total}</span>
            </div>
          ) : undefined}
        />
      </div>

      {!cat.isListing ? (
        <QuoteDiscoveryHome categories={cat.categories} brands={cat.brands} products={cat.products} loading={cat.loading} error={cat.error} onBrowseAll={() => cat.setViewAll(true)} onSelectCategory={cat.setCategorySlug} onSelectBrand={cat.setBrandSlug} getBasketQty={basketQtyForProduct} onAddProduct={addProduct} onSetBasketQty={basket.setCatalogueItemQuantity} onRetry={cat.reload} />
      ) : (
        <div className={showDesktopSidebar ? 'lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6' : ''}>
          {showDesktopSidebar && (
            <aside aria-label="Product filters" className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-xl lg:border lg:border-[var(--brand-border)] lg:bg-white lg:p-3.5">
              <QuoteFacetPanel categories={cat.categories} brands={cat.brands} facets={cat.facets} selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug} activeSpecs={cat.specFilters} onSelectCategory={cat.setCategorySlug} onSelectBrand={cat.setBrandSlug} onToggleSpec={cat.toggleSpec} onClearAll={cat.resetFilters} onCollapse={() => setSidebarOpen(false)} />
            </aside>
          )}
          <section id="catalogue-results" aria-label="Products" aria-busy={cat.loading} className="min-w-0 space-y-3">
            <QuoteActiveFiltersBar categories={cat.categories} brands={cat.brands} facets={cat.facets} selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug} selectedSpecs={cat.specFilters} query={cat.search} onClearCategory={() => cat.setCategorySlug('')} onClearBrand={() => cat.setBrandSlug('')} onClearSpec={cat.toggleSpec} onClearQuery={() => cat.setSearch('')} onClearAll={cat.resetFilters} />
            {cat.loading ? (
              <SkeletonPanel variant="cards" label="Loading quote catalogue" />
            ) : cat.error ? (
              <ErrorView message={cat.error} onRetry={cat.reload} />
            ) : cat.products.length === 0 ? (
              <StateBanner tone="empty" message="No published catalogue products match your current filters." action={<Link href="/quote/basket?unlisted=1#unlisted" className="sd-compact inline-flex min-h-[36px] items-center rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white">Request Unlisted Item</Link>} />
            ) : (
              <div className={`grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 ${showDesktopSidebar ? 'lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-4 xl:grid-cols-5'}`}>
                {cat.products.map((product) => (
                  <QuoteProductCard key={product.id} product={product} inBasketQty={basketQtyForProduct(product.id)} onAddToBasket={(variantId) => addProduct(product, variantId, 1)} onSetBasketQty={(variantId, nextQty) => basket.setCatalogueItemQuantity(product.id, variantId, nextQty)} />
                ))}
              </div>
            )}
            {cat.total > cat.pageSize && <PaginationBar page={cat.page} pages={cat.pages} limit={cat.pageSize} total={cat.total} itemLabel="products" onPageChange={cat.setPage} />}
          </section>
        </div>
      )}

      <QuoteFilterDialog open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)} categories={cat.categories} brands={cat.brands} facets={cat.facets} selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug} activeSpecs={cat.specFilters} activeFilterCount={activeFilterCount} onSelectCategory={cat.setCategorySlug} onSelectBrand={cat.setBrandSlug} onToggleSpec={cat.toggleSpec} onClearAll={cat.resetFilters} />
      <QuoteFixedFooter variant="storefront" totalQuantity={basket.totalQuantity} isMounted={basket.isMounted} />
    </div>
  );
}
