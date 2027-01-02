'use client';

import { useId, useState } from 'react';
import type { QuoteCategoryResponse } from '@servicedunia/contracts';
import { CatalogueChoices } from './CatalogueChoices';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav, type TabOption } from '@/components/ui/Tabs';
type DiscoveryTab = 'categories' | 'brands';

interface QuoteDiscoveryTabsProps {
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  onBrowseAll: () => void;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
}

/** Accessible tabbed Category & Brand discovery navigation for the full catalogue. */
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
  const visibleCats = rootCategories.length > 0 ? rootCategories : categories;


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
            <CatalogueChoices categories={visibleCats} onSelect={onSelectCategory} />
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
        tabIndex={activeTab === 'brands' && brands.length === 0 ? 0 : undefined}
      >
        <div className="pt-3.5 space-y-2.5">
          {brands.length === 0 ? (
            <StateBanner
              tone="info"
              message="No brand filters are listed yet. Generic and unbranded hardware can be browsed under categories."
            />
          ) : (
            <CatalogueChoices brands={brands} onSelect={onSelectBrand} />
          )}
        </div>
      </div>
    </section>
  );
}

