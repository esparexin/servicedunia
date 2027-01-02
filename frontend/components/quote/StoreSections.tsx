'use client';

import { useEffect, useState } from 'react';
import type { StoreSection } from '@servicedunia/contracts';
import { CatalogueChoices } from './CatalogueChoices';
import { QuoteProductGrid, type QuoteBasket } from './QuoteProductGrid';
import { StoreBanner } from './StoreBanner';
import { StoreRail } from './StoreRail';

export function StoreLayout({ section, basket, priority }: { section: StoreSection; basket?: QuoteBasket; priority?: boolean }) {
  const { template, products, categories, brands, tiles } = section;
  const label = tiles[0].heading;
  const cards = tiles.map((item, i) => <StoreBanner key={i} item={item} section={section} priority={priority && !i} />);
  if (template === 'carousel' && cards.length > 1) return <StoreRail full label={label}>{cards}</StoreRail>;
  const layout = template === 'bento' ? '@min-[640px]:grid-cols-[2fr_1fr] @min-[640px]:[&>*:first-child]:row-span-2' :
    cards.length === 3 ? '@min-[640px]:grid-cols-3' : '@min-[480px]:grid-cols-2';
  return (
    <div className="@container min-w-0 space-y-3">
      {cards.length > 1 ? <div className={`grid gap-3 ${layout}`}>{cards}</div> : cards}
      {products.length > 0 && <QuoteProductGrid products={products} template={template} basket={basket} label={label} />}
      {categories.length > 0 && <CatalogueChoices categories={categories} />}
      {brands.length > 0 && <CatalogueChoices brands={brands} />}
    </div>
  );
}

export function StoreSections({ sections, basket }: { sections: StoreSection[]; basket: QuoteBasket }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const ends = sections.flatMap(section => section.ends ? [Date.parse(section.ends)] : []);
    const next = Math.min(...ends.filter(end => end > now));
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(2147483647, Math.max(0, next - Date.now())));
    return () => window.clearTimeout(timer);
  }, [sections, now]);
  return sections.filter(section => !section.ends || Date.parse(section.ends) > now).map((section, index) =>
    <StoreLayout key={section.id} section={section} basket={basket} priority={index === 0 && section.page === 'discovery'} />);
}
