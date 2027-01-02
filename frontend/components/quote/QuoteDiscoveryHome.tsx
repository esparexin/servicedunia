'use client';

import type { PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteDiscoveryTabs } from './QuoteDiscoveryTabs';
import { QuoteProductCard } from './QuoteProductCard';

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

/** Discovery catalogue ordering: Tabbed Category/Brand Navigation -> Featured Hardware. */
export function QuoteDiscoveryHome({
  categories, brands, products, loading, error,
  onBrowseAll, onSelectCategory, onSelectBrand,
  getBasketQty, onAddProduct, onSetBasketQty, onRetry,
}: QuoteDiscoveryHomeProps) {
  return (
    <div className="min-w-0 space-y-6 sm:space-y-7">
      <QuoteDiscoveryTabs
        categories={categories}
        brands={brands}
        onBrowseAll={onBrowseAll}
        onSelectCategory={onSelectCategory}
        onSelectBrand={onSelectBrand}
      />

      <section aria-labelledby="quote-recent-heading" className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="quote-recent-heading" className="text-sm sm:text-base font-semibold tracking-tight text-[var(--brand-text)]">
            Featured Hardware
          </h2>
          <button
            type="button"
            onClick={onBrowseAll}
            className="sd-compact inline-flex min-h-[36px] items-center text-xs font-semibold text-[var(--brand-primary)] hover:underline"
          >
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
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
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
    </div>
  );
}
