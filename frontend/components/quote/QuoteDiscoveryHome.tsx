'use client';

import type { PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';
import { GridIcon } from '@/components/ui/Icons';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteBrandLogo } from './QuoteBrandLogo';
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

/** Discovery storefront ordering: Shop by Category -> Featured Hardware -> Shop by Brand. */
export function QuoteDiscoveryHome({
  categories, brands, products, loading, error,
  onBrowseAll, onSelectCategory, onSelectBrand,
  getBasketQty, onAddProduct, onSetBasketQty, onRetry,
}: QuoteDiscoveryHomeProps) {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const parentIds = new Set(categories.map((c) => c.parentId).filter(Boolean));
  const preferred = categories.length > 2 ? categories.filter((c) => !parentIds.has(c.id)) : categories;
  const visibleCats = (preferred.length > 0 ? preferred : categories).slice(0, 8);

  return (
    <div className="space-y-6">
      {visibleCats.length > 0 && (
        <section aria-labelledby="quote-cat-heading" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="quote-cat-heading" className="text-xs sm:text-sm font-medium text-[var(--brand-muted)]">
              Shop by Category
            </h2>
            {categories.length > 8 && (
              <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-medium text-[var(--brand-primary)] hover:underline">
                View All &rarr;
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 min-[340px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {visibleCats.map((cat) => {
              const parentName = cat.parentId ? byId.get(cat.parentId)?.name : undefined;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className="flex min-h-[56px] items-center gap-2.5 rounded-xl border border-[var(--brand-border)] bg-white p-2.5 text-left transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/30"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-primary-light)] text-[var(--brand-primary)]">
                    {cat.imageUrl ? (
                      <QuoteProductThumb src={cat.imageUrl} alt={cat.name} className="h-full w-full object-contain p-0.5" />
                    ) : (
                      <GridIcon className="h-4 w-4 shrink-0" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    {parentName && <span className="block truncate text-[10px] text-[var(--brand-muted)]">{parentName}</span>}
                    <span className="line-clamp-2 block text-xs font-medium leading-snug text-[var(--brand-text)]">{cat.name}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <section aria-labelledby="quote-recent-heading" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-recent-heading" className="text-xs sm:text-sm font-medium text-[var(--brand-muted)]">
            Featured Hardware
          </h2>
          <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-medium text-[var(--brand-primary)] hover:underline">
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
          <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
            {products.slice(0, 8).map((product) => (
              <QuoteProductCard
                key={product.id}
                product={product}
                inBasketQty={getBasketQty(product.id)}
                onAddToBasket={(variantId) => onAddProduct(product, variantId, 1)}
                onSetBasketQty={(variantId, nextQty) => onSetBasketQty(product.id, variantId, nextQty)}
              />
            ))}
          </div>
        )}
      </section>

      {brands.length > 0 && (
        <section aria-labelledby="quote-brand-heading" className="space-y-2.5">
          <h2 id="quote-brand-heading" className="text-xs sm:text-sm font-medium text-[var(--brand-muted)]">
            Shop by Brand
          </h2>
          <div className="flex flex-wrap gap-2.5">
            {brands.slice(0, 12).map((brand) => (
              <button
                key={brand.id}
                type="button"
                aria-label={`Browse ${brand.name} products`}
                onClick={() => onSelectBrand(brand.slug)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-xl border border-[var(--brand-border)] bg-white px-4 py-2 transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/30"
              >
                <QuoteBrandLogo slug={brand.slug} name={brand.name} />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
