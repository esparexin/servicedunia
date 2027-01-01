'use client';

import Link from 'next/link';
import type { PublicQuoteProductDto, QuoteCategoryResponse } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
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

export function QuoteDiscoveryHome({
  categories, brands, products, loading, error,
  onBrowseAll, onSelectCategory, onSelectBrand,
  getBasketQty, onAddProduct, onSetBasketQty, onRetry,
}: QuoteDiscoveryHomeProps) {
  const byId = new Set(categories.map((c) => c.id));
  const rootCats = categories.filter((c) => !c.parentId || !byId.has(c.parentId)).slice(0, 12);

  return (
    <div className="space-y-6">
      {rootCats.length > 0 && (
        <section aria-labelledby="quote-cat-heading" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 id="quote-cat-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">Browse by Category</h2>
            <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">All categories &rarr;</button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-1 snap-x snap-mandatory sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-4 xl:grid-cols-6">
            {rootCats.map((cat) => (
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
          <h2 id="quote-brand-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">Browse by Brand</h2>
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
          <h2 id="quote-recent-heading" className="text-sm font-bold text-[var(--brand-text)] sm:text-base">Featured Hardware</h2>
          <Button type="button" size="sm" variant="ghost" onClick={onBrowseAll}>Browse all &rarr;</Button>
        </div>
        {loading ? (
          <SkeletonPanel variant="cards" label="Loading quote storefront" />
        ) : error ? (
          <ErrorView message={error} onRetry={onRetry} />
        ) : products.length === 0 ? (
          <StateBanner tone="empty" message="Catalogue coming soon. Request any hardware product for a custom quotation." action={<Link href="/quote/basket?unlisted=1#unlisted" className="sd-compact inline-flex min-h-[36px] items-center rounded-lg bg-[var(--brand-primary)] px-3.5 text-xs font-semibold text-white">Request Unlisted Item</Link>} />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--brand-border)] pt-4">
        <p className="text-xs sm:text-sm font-medium text-[var(--brand-muted)]">Can&apos;t find the product or custom cable length you need?</p>
        <Link href="/quote/basket?unlisted=1#unlisted" className="sd-compact inline-flex min-h-[40px] items-center rounded-lg border border-[var(--brand-border-strong)] bg-white px-4 text-xs sm:text-sm font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
          Request a Custom Product
        </Link>
      </div>
    </div>
  );
}
