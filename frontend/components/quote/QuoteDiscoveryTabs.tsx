'use client';

import { useId, useState } from 'react';
import type { QuoteCategoryResponse } from '@servicedunia/contracts';
import { GridIcon } from '@/components/ui/Icons';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav, type TabOption } from '@/components/ui/Tabs';
import { QuoteBrandLogo } from './QuoteBrandLogo';
import { QuoteProductThumb } from './QuoteProductThumb';

type DiscoveryTab = 'categories' | 'brands';

interface QuoteDiscoveryTabsProps {
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  onBrowseAll: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
}

/** Accessible tabbed Category & Brand discovery navigation above Featured Hardware. */
export function QuoteDiscoveryTabs({
  categories,
  brands,
  onBrowseAll,
  onSelectCategory,
  onSelectBrand,
}: QuoteDiscoveryTabsProps) {
  const [activeTab, setActiveTab] = useState<DiscoveryTab>('categories');
  const tabIdPrefix = useId();

  const byId = new Map(categories.map((c) => [c.id, c]));
  const rootCategories = categories.filter((c) => !c.parentId || !byId.has(c.parentId));
  const visibleCats = (rootCategories.length > 0 ? rootCategories : categories).slice(0, 8);
  const visibleBrands = brands.slice(0, 18);

  const tabs: TabOption<DiscoveryTab>[] = [
    { id: 'categories', label: 'Browse by Category', badge: visibleCats.length > 0 ? String(visibleCats.length) : undefined },
    { id: 'brands', label: 'Browse by Brand', badge: brands.length > 0 ? String(brands.length) : undefined },
  ];

  return (
    <section aria-label="Browse catalogue by category or brand" className="min-w-0">
      <TabsNav
        tabs={tabs}
        activeId={activeTab}
        onChange={setActiveTab}
        ariaLabel="Catalogue browse modes"
        idPrefix={tabIdPrefix}
      />

      <div
        role="tabpanel"
        id={`${tabIdPrefix}-panel-categories`}
        aria-labelledby={`${tabIdPrefix}-categories`}
        hidden={activeTab !== 'categories'}
        tabIndex={activeTab === 'categories' && visibleCats.length === 0 ? 0 : undefined}
      >
        <div className="pt-3.5 space-y-2.5">
          {visibleCats.length === 0 ? (
            <StateBanner tone="empty" message="No published hardware categories are currently available." />
          ) : (
            <div className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {visibleCats.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.slug)}
                  className="flex min-h-[60px] min-w-0 items-center gap-3 rounded-xl border border-[var(--brand-border)] bg-white p-3 text-left transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/35"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--brand-border-subtle)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]">
                    {cat.imageUrl ? (
                      <QuoteProductThumb src={cat.imageUrl} alt={cat.name} className="h-full w-full object-contain p-0.5" />
                    ) : (
                      <GridIcon className="h-4 w-4 shrink-0" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-[13px] font-semibold leading-snug text-[var(--brand-text)]">
                      {cat.name}
                    </span>
                    {typeof cat.productCount === 'number' && (
                      <span className="block truncate text-[11px] tabular-nums text-[var(--brand-muted)]">
                        {cat.productCount} {cat.productCount === 1 ? 'product' : 'products'}
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
          {(rootCategories.length > visibleCats.length || categories.length > visibleCats.length) && (
            <div className="flex justify-end">
              <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">
                View all categories &rarr;
              </button>
            </div>
          )}
        </div>
      </div>

      <div
        role="tabpanel"
        id={`${tabIdPrefix}-panel-brands`}
        aria-labelledby={`${tabIdPrefix}-brands`}
        hidden={activeTab !== 'brands'}
        tabIndex={activeTab === 'brands' && visibleBrands.length === 0 ? 0 : undefined}
      >
        <div className="pt-3.5 space-y-2.5">
          {visibleBrands.length === 0 ? (
            <StateBanner
              tone="info"
              message="No brand filters are listed yet. Generic and unbranded hardware can be browsed under categories."
            />
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {visibleBrands.map((brand) => (
                <button
                  key={brand.id}
                  type="button"
                  aria-label={`Browse ${brand.name} products`}
                  onClick={() => onSelectBrand(brand.slug)}
                  className="flex min-h-[56px] min-w-0 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-white px-3.5 py-2.5 transition-colors hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]/35"
                >
                  <QuoteBrandLogo slug={brand.slug} name={brand.name} />
                </button>
              ))}
            </div>
          )}
          {brands.length > visibleBrands.length && (
            <div className="flex justify-end">
              <button type="button" onClick={onBrowseAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">
                Browse all brands &rarr;
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

