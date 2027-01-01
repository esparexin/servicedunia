'use client';

import type { PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteProductCard } from './QuoteProductCard';
import { QuoteProductThumb } from './QuoteProductThumb';

interface QuoteDiscoveryHomeProps {
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  products: PublicQuoteProductDto[];
  loading: boolean;
  error: string | null;
  onBrowseAll: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
  getBasketQty: (productId: string) => number;
  onAddProduct: (product: PublicQuoteProductDto, variantId: string | null, qty?: number) => void;
  onSetBasketQty: (productId: string, variantId: string | null, qty: number) => void;
  onRetry: () => void;
}

/** SmartQuote Discovery Home: horizontally swipeable mobile shelves expanding into clean desktop grids. */
export function QuoteDiscoveryHome({
  categories, brands, products, loading, error,
  onBrowseAll, onSelectCategory, onSelectBrand,
  getBasketQty, onAddProduct, onSetBasketQty, onRetry,
}: QuoteDiscoveryHomeProps) {
  const byId = new Set(categories.map((c) => c.id));
  const rootCats = categories.filter((c) => !c.parentId || !byId.has(c.parentId));
  const visibleCats = (rootCats.length > 0 ? rootCats : categories).slice(0, 12);

  return (
    <div className="space-y-6">
      {visibleCats.length > 0 && (
        <section aria-labelledby="quote-cat-heading" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="quote-cat-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
              Browse by Category
            </h2>
            <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">
              All categories &rarr;
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4 xl:grid-cols-6">
            {visibleCats.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="snap-start flex min-w-[164px] shrink-0 items-center gap-2.5 rounded-xl border border-[var(--brand-border)] bg-white p-3 text-left transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/35 sm:min-w-0"
              >
                {cat.imageUrl && (
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[var(--brand-border)] bg-white p-1">
                    <QuoteProductThumb src={cat.imageUrl} alt={cat.name} className="h-full w-full object-contain" iconClassName="h-4 w-4 text-slate-300" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-xs font-semibold text-[var(--brand-text)] sm:text-sm">{cat.name}</span>
                  <span className="block text-[11px] font-medium text-[var(--brand-muted)]">View products &rarr;</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {brands.length > 0 && (
        <section aria-labelledby="quote-brand-heading" className="space-y-2.5">
          <h2 id="quote-brand-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
            Browse by Brand
          </h2>
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-4 sm:overflow-visible md:grid-cols-6">
            {brands.slice(0, 12).map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() => onSelectBrand(brand.slug)}
                className="snap-start flex min-h-[52px] min-w-[120px] shrink-0 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/30 sm:min-w-0"
              >
                <span className="truncate">{brand.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="quote-recent-heading" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-recent-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
            Featured Hardware
          </h2>
          <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">
            Browse all &rarr;
          </button>
        </div>
        {loading ? (
          <SkeletonPanel variant="cards" label="Loading quote storefront" />
        ) : error ? (
          <ErrorView message={error} onRetry={onRetry} />
        ) : products.length === 0 ? (
          <StateBanner tone="empty" message="No published catalogue products are currently available." />
        ) : (
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible lg:grid-cols-4">
            {products.slice(0, 8).map((product) => (
              <div key={product.id} className="snap-start w-[47vw] min-w-[162px] max-w-[208px] shrink-0 sm:w-auto sm:min-w-0 sm:max-w-none">
                <QuoteProductCard
                  product={product}
                  inBasketQty={getBasketQty(product.id)}
                  onAddToBasket={(variantId) => onAddProduct(product, variantId, 1)}
                  onSetBasketQty={(variantId, nextQty) => onSetBasketQty(product.id, variantId, nextQty)}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
