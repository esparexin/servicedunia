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

/** SmartQuote Discovery Home with compact adaptive category/brand chips and balanced hardware grid. */
export function QuoteDiscoveryHome({
  categories, brands, products, loading, error,
  onBrowseAll, onSelectCategory, onSelectBrand,
  getBasketQty, onAddProduct, onSetBasketQty, onRetry,
}: QuoteDiscoveryHomeProps) {
  const parentIds = new Set(categories.map((c) => c.parentId).filter(Boolean));
  const leafOrAllCats = categories.length > 2 ? categories.filter((c) => !parentIds.has(c.id)) : categories;
  const visibleCats = (leafOrAllCats.length > 0 ? leafOrAllCats : categories).slice(0, 12);

  return (
    <div className="space-y-6">
      {visibleCats.length > 0 && (
        <section aria-labelledby="quote-cat-heading" className="space-y-2.5">
          <h2 id="quote-cat-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
            Browse by Category
          </h2>
          <div className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory sm:flex-wrap sm:overflow-visible sm:pb-0">
            {visibleCats.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="snap-start inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-white px-3.5 py-2 text-left text-xs sm:text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/40 hover:text-[var(--brand-primary)]"
              >
                {cat.imageUrl && (
                  <span className="h-6 w-6 shrink-0 overflow-hidden rounded bg-white">
                    <QuoteProductThumb src={cat.imageUrl} alt={cat.name} className="h-full w-full object-contain" iconClassName="h-3.5 w-3.5 text-slate-300" />
                  </span>
                )}
                <span className="whitespace-nowrap">{cat.name}</span>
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
          <div className="flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory sm:flex-wrap sm:overflow-visible sm:pb-0">
            {brands.slice(0, 12).map((brand) => (
              <button
                key={brand.id}
                type="button"
                onClick={() => onSelectBrand(brand.slug)}
                className="snap-start inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/35 hover:text-[var(--brand-primary)]"
              >
                <span>{brand.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="quote-recent-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-recent-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">
            Featured Hardware
          </h2>
          <button type="button" onClick={onBrowseAll} className="sd-compact text-xs sm:text-sm font-semibold text-[var(--brand-primary)] hover:underline">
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
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:gap-3.5 sm:overflow-visible lg:grid-cols-4">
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
