'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import {
  consumePendingQuoteRestoreScroll,
  saveQuoteCatalogueSnapshot,
  updateQuoteCatalogueScroll,
  type QuoteCategoryPageData,
} from '@/lib/quote-catalogue-state';
import { BreadcrumbNav } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { StateBanner } from '@/components/ui/StateBanner';
import { QuoteProductCard } from './QuoteProductCard';

/** Server-hydrated indexable category landing view with child navigation and basket support. */
export function QuoteCategoryLandingView({ data }: { data: QuoteCategoryPageData }) {
  const basket = useQuoteBasket();
  const category = data.category;

  useEffect(() => {
    if (!category) return undefined;
    const restoreY = consumePendingQuoteRestoreScroll();
    if (restoreY !== null && restoreY > 0) window.requestAnimationFrame(() => window.scrollTo(0, restoreY));
    saveQuoteCatalogueSnapshot({
      url: `${window.location.pathname}${window.location.search}`,
      requestKey: `category:${category.slug}`,
      categories: [],
      brands: [],
      products: data.products,
      facets: [],
      total: data.total,
      scrollY: window.scrollY,
    });
    const onScroll = () => updateQuoteCatalogueScroll(window.scrollY);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [category, data.products, data.total]);

  if (data.error || !category) {
    return (
      <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 lg:px-8">
        <ErrorView message={data.error || 'Category unavailable.'} />
      </div>
    );
  }

  const getBasketQty = (productId: string) =>
    basket.items.filter((i) => i.productId === productId).reduce((sum, i) => sum + i.quantity, 0);

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Quote Catalogue', href: '/quote' },
    ...data.ancestors.map((a) => ({ label: a.name, href: `/quote/category/${a.slug}` })),
    { label: category.name },
  ];

  return (
    <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-5">
        <BreadcrumbNav items={breadcrumbItems} />

        <header className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-[var(--brand-border)] pb-4">
          {category.imageUrl && (
            <img
              src={category.imageUrl}
              alt={category.imageAlt || category.name}
              className="h-20 w-20 shrink-0 rounded-xl border border-[var(--brand-border)] object-cover bg-white"
            />
          )}
          <div className="space-y-1.5 min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--brand-text)]">
              {category.name}
            </h1>
            <p className="text-sm text-[var(--brand-muted)] leading-relaxed">
              {category.description ||
                `Browse ${category.name} hardware models supported by ${BUSINESS_SETTINGS.brandName} across ${BUSINESS_SETTINGS.address.city} and nearby service areas for custom itemized quotations.`}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <Link href={`/quote?category=${category.slug}`} className="font-semibold text-[var(--brand-primary)] hover:underline">
                Filter {category.name} specifications &rarr;
              </Link>
              <Link href="/quote" className="text-[var(--brand-muted)] hover:text-[var(--brand-primary)] hover:underline">
                Browse all categories
              </Link>
            </div>
          </div>
        </header>

        {data.children.length > 0 && (
          <section aria-labelledby="quote-subcategories-heading" className="space-y-2">
            <h2 id="quote-subcategories-heading" className="text-xs font-bold uppercase tracking-wider text-[var(--brand-muted)]">
              Subcategories
            </h2>
            <div className="flex flex-wrap gap-2">
              {data.children.map((child) => (
                <Link
                  key={child.id}
                  href={`/quote/category/${child.slug}`}
                  className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                >
                  <span>{child.name}</span>
                  {typeof child.productCount === 'number' && (
                    <span className="text-[var(--brand-muted)]">({child.productCount})</span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}

        {data.products.length === 0 ? (
          <StateBanner tone="empty" message={`No published products found under ${category.name} yet.`} />
        ) : (
          <section aria-label={`${category.name} hardware products`} className="space-y-3">
            <p className="text-xs text-[var(--brand-muted)]">
              Showing {data.products.length} of {data.total} {data.total === 1 ? 'product' : 'products'} in {category.name}
            </p>
            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {data.products.map((product) => (
                <QuoteProductCard
                  key={product.id}
                  product={product}
                  inBasketQty={getBasketQty(product.id)}
                  onAddToBasket={(vid) => basket.addProduct(product, vid, 1)}
                  onSetBasketQty={(vid, nextQty) => basket.setCatalogueItemQuantity(product.id, vid, nextQty)}
                />
              ))}
            </div>
          </section>
        )}
    </div>
  );
}
