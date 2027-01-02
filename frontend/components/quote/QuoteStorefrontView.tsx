'use client';

import { useState } from 'react';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { useQuoteCatalogue } from '@/hooks/useQuoteCatalogue';
import type { QuoteStorefrontInitialData } from '@/lib/quote-catalogue-state';
import { ErrorView } from '@/components/ui/ErrorView';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { QuoteActiveFiltersBar } from './QuoteActiveFiltersBar';
import { QuoteDiscoveryHome } from './QuoteDiscoveryHome';
import { QuoteFacetPanel } from './QuoteFacetPanel';
import { QuoteFilterDialog } from './QuoteFilterDialog';
import { QuoteFixedFooter } from './QuoteFixedFooter';
import { QuoteListingToolbar } from './QuoteListingToolbar';
import { QuoteProductCard } from './QuoteProductCard';
import { QuoteSearchInput } from './QuoteSearchInput';
import { QuoteSubcategoryBar } from './QuoteSubcategoryBar';

export function QuoteStorefrontView({ initialData }: { initialData?: QuoteStorefrontInitialData }) {
  const cat = useQuoteCatalogue(initialData);
  const basket = useQuoteBasket();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const hasFiltersAvailable = cat.categories.length > 1 || cat.brands.length > 0 || cat.facets.length > 0;
  const showDesktopSidebar = cat.isListing && hasFiltersAvailable && sidebarOpen;

  const basketQtyForProduct = (productId: string) =>
    basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

  const resetAll = () => { cat.resetFilters(); };
  const activeFilterCount =
    (cat.categories.length > 1 && cat.categorySlug ? 1 : 0) +
    (cat.brandSlug ? 1 : 0) +
    Object.values(cat.specFilters).reduce((sum, list) => sum + list.length, 0);
  const activeCat = cat.categorySlug ? cat.categories.find((c) => c.slug === cat.categorySlug) : undefined;
  const parentCat = activeCat?.parentId ? cat.categories.find((c) => c.id === activeCat.parentId) : undefined;
  const catLabel = activeCat?.name ?? (cat.categorySlug || undefined);
  const brandLabel = cat.brandSlug ? cat.brands.find((b) => b.slug === cat.brandSlug)?.name : undefined;
  const listingHeading = catLabel || (brandLabel ? `${brandLabel} Products` : cat.search.trim() ? `Results for "${cat.search.trim()}"` : 'All Products');
  const hasCartItems = basket.isMounted && basket.totalQuantity > 0;

  return (
    <>
      {!cat.isListing && (
        <div className="hidden md:block sticky top-14 z-30 border-b border-[var(--brand-border)] bg-white/95 backdrop-blur px-6 py-2.5 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <QuoteSearchInput value={cat.search} onChange={cat.setSearch} placeholder="Search products..." className="max-w-xl" />
          </div>
        </div>
      )}

      <div className={`mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-5 lg:px-8 ${hasCartItems ? 'pb-12 md:pb-16' : ''}`}>
        <h1 className="sr-only">ServiceDunia Hardware Catalogue</h1>
        <div className={mobileFilterOpen ? 'hidden md:block space-y-4' : 'space-y-4'}>
          {cat.isListing && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-[var(--brand-muted)]">
                <button type="button" onClick={cat.goHome} className="sd-compact font-normal hover:text-[var(--brand-primary)] hover:underline">Home</button>
                {parentCat && (
                  <>
                    <span aria-hidden="true">/</span>
                    <button type="button" onClick={() => cat.setCategorySlug(parentCat.slug)} className="sd-compact font-normal hover:text-[var(--brand-primary)] hover:underline">{parentCat.name}</button>
                  </>
                )}
                <span aria-hidden="true">/</span>
                <span className="font-medium text-[var(--brand-text)] truncate">{listingHeading}</span>
              </div>
              <QuoteSubcategoryBar categories={cat.categories} selectedCategorySlug={cat.categorySlug} onSelectCategory={cat.setCategorySlug} />
              <QuoteListingToolbar
                query={cat.search} onQueryChange={cat.setSearch} sort={cat.sort} onSortChange={cat.setSort}
                hasFiltersAvailable={hasFiltersAvailable} sidebarOpen={sidebarOpen} activeFilterCount={activeFilterCount}
                shownCount={cat.products.length} totalCount={cat.total} loading={cat.loading}
                onOpenMobileFilters={() => setMobileFilterOpen(true)} onOpenDesktopSidebar={() => setSidebarOpen(true)}
              />
            </div>
          )}

          {!cat.isListing ? (
            <QuoteDiscoveryHome
              categories={cat.categories} brands={cat.brands} products={cat.products}
              loading={cat.loading} error={cat.error} onBrowseAll={() => cat.setViewAll(true)}
              onSelectCategory={cat.setCategorySlug} onSelectBrand={cat.setBrandSlug}
              getBasketQty={basketQtyForProduct} onAddProduct={basket.addProduct}
              onSetBasketQty={basket.setCatalogueItemQuantity} onRetry={cat.reload}
            />
          ) : (
            <div className={showDesktopSidebar ? 'lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6' : ''}>
              {showDesktopSidebar && (
                <aside aria-label="Product filters" className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-xl lg:border lg:border-[var(--brand-border)] lg:bg-white lg:p-3.5">
                  <QuoteFacetPanel
                    categories={cat.categories} brands={cat.brands} facets={cat.facets}
                    selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug} activeSpecs={cat.specFilters}
                    onSelectCategory={cat.setCategorySlug} onSelectBrand={cat.setBrandSlug} onToggleSpec={cat.toggleSpec}
                    onClearAll={resetAll} onCollapse={() => setSidebarOpen(false)}
                  />
                </aside>
              )}
              <section id="catalogue-results" aria-label="Products" aria-busy={cat.loading} className="min-w-0 space-y-3">
                <QuoteActiveFiltersBar
                  categories={cat.categories} brands={cat.brands} facets={cat.facets}
                  selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug} selectedSpecs={cat.specFilters}
                  query={cat.search} onClearCategory={() => cat.setCategorySlug('')}
                  onClearBrand={() => cat.setBrandSlug('')} onClearSpec={cat.toggleSpec}
                  onClearQuery={() => cat.setSearch('')} onClearAll={resetAll}
                />
                {cat.loading ? (
                  <SkeletonPanel variant="cards" label="Loading quote catalogue" />
                ) : cat.error ? (
                  <ErrorView message={cat.error} onRetry={cat.reload} />
                ) : cat.products.length === 0 ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-[var(--brand-border)] bg-white p-8 text-center">
                    <h2 className="text-sm font-medium text-[var(--brand-text)]">No products found</h2>
                    <p className="mt-1 max-w-sm text-xs text-[var(--brand-muted)]">Try another search or clear your filters.</p>
                    <button type="button" onClick={resetAll} className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--brand-primary-hover)]">Clear Filters</button>
                  </div>
                ) : (
                  <div className={`grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 ${showDesktopSidebar ? 'lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-4 xl:grid-cols-5'}`}>
                    {cat.products.map((product) => (
                      <QuoteProductCard
                        key={product.id} product={product} inBasketQty={basketQtyForProduct(product.id)}
                        onAddToBasket={(variantId) => basket.addProduct(product, variantId, 1)}
                        onSetBasketQty={(variantId, nextQty) => basket.setCatalogueItemQuantity(product.id, variantId, nextQty)}
                      />
                    ))}
                  </div>
                )}
                {cat.total > cat.pageSize && <PaginationBar page={cat.page} pages={cat.pages} limit={cat.pageSize} total={cat.total} itemLabel="products" onPageChange={cat.setPage} />}
              </section>
            </div>
          )}
        </div>
        <QuoteFilterDialog
          open={mobileFilterOpen} onClose={() => setMobileFilterOpen(false)}
          categories={cat.categories} brands={cat.brands} facets={cat.facets}
          selectedCategory={cat.categorySlug} selectedBrand={cat.brandSlug}
          activeSpecs={cat.specFilters} onApply={cat.applyFilters}
        />
        <QuoteFixedFooter variant="storefront" isListing={cat.isListing} totalQuantity={basket.totalQuantity} isMounted={basket.isMounted} />
      </div>
    </>
  );
}
