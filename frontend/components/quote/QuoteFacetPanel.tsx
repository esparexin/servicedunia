'use client';

import { useMemo, useState } from 'react';
import type { PublicAttributeFacet, QuoteCategoryResponse, SpecFilterMap } from '@servicedunia/contracts';
import { flattenQuoteCategories } from '@/lib/quote-api';

interface QuoteFacetPanelProps {
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  facets: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  activeSpecs: SpecFilterMap;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
  onToggleSpec: (key: string, value: string) => void;
  onClearAll: () => void;
  onCollapse?: () => void;
  showHeader?: boolean;
}

const optCls = (active: boolean) =>
  `flex min-h-[40px] flex-1 items-center justify-between gap-2 rounded-lg px-2.5 text-left text-xs transition ${
    active ? 'bg-[var(--brand-primary-light)] font-semibold text-[var(--brand-primary)]' : 'font-medium text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)]'
  }`;

/** Unified SmartQuote expandable Category tree, Brand filter, and Attribute Spec facets. */
export function QuoteFacetPanel({
  categories, brands, facets, selectedCategory, selectedBrand, activeSpecs,
  onSelectCategory, onSelectBrand, onToggleSpec, onClearAll, onCollapse, showHeader = true,
}: QuoteFacetPanelProps) {
  const orderedCategories = useMemo(() => flattenQuoteCategories(categories), [categories]);
  const childrenMap = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of categories) if (c.parentId) map.set(c.parentId, [...(map.get(c.parentId) ?? []), c.id]);
    return map;
  }, [categories]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    const init = new Set<string>();
    let cur = categories.find((c) => c.slug === selectedCategory);
    while (cur?.parentId && byId.has(cur.parentId)) { init.add(cur.parentId); cur = byId.get(cur.parentId); }
    if (categories.length <= 12) orderedCategories.filter((x) => x.depth === 0).forEach((x) => init.add(x.cat.id));
    return init;
  });

  const isVisibleNode = (cat: QuoteCategoryResponse) => {
    const byId = new Map(categories.map((c) => [c.id, c]));
    let cur = cat.parentId ? byId.get(cat.parentId) : undefined;
    while (cur) { if (!expandedIds.has(cur.id)) return false; cur = cur.parentId ? byId.get(cur.parentId) : undefined; }
    return true;
  };
  const toggleGroup = (id: string) => setExpandedIds((prev) => {
    const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next;
  });

  const hasFilters = Boolean(selectedBrand || (categories.length > 1 && selectedCategory) || Object.keys(activeSpecs).length > 0);
  if (categories.length <= 1 && brands.length === 0 && facets.length === 0) return null;

  return (
    <div className="space-y-4">
      {showHeader && (
        <div className="flex items-center justify-between border-b border-[var(--brand-border)] pb-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-text)]">Filters</h2>
          <div className="flex items-center gap-2.5">
            {hasFilters && <button type="button" onClick={onClearAll} className="sd-compact text-xs font-semibold text-[var(--brand-primary)] hover:underline">Clear</button>}
            {onCollapse && <button type="button" onClick={onCollapse} aria-label="Hide filters sidebar" className="sd-compact text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)]">Hide</button>}
          </div>
        </div>
      )}

      {orderedCategories.length > 1 && (
        <fieldset className="space-y-1">
          <legend className="text-xs font-semibold text-[var(--brand-muted)] mb-1">Categories</legend>
          <button type="button" aria-pressed={!selectedCategory} onClick={() => onSelectCategory('')} className={`${optCls(!selectedCategory)} w-full`}>
            <span>All categories</span>{!selectedCategory && <span aria-hidden="true">✓</span>}
          </button>
          {orderedCategories.map(({ cat, depth }) => {
            if (!isVisibleNode(cat)) return null;
            const active = selectedCategory === cat.slug;
            const hasChildren = (childrenMap.get(cat.id)?.length ?? 0) > 0;
            const open = expandedIds.has(cat.id);
            return (
              <div key={cat.id} className="flex items-center gap-1" style={depth > 0 ? { paddingLeft: `${Math.min(depth, 3) * 0.75}rem` } : undefined}>
                <button type="button" aria-pressed={active} onClick={() => onSelectCategory(active ? '' : cat.slug)} className={`${optCls(active)} py-1.5`}>
                  <span className="leading-snug text-left">{cat.name}</span>{active && <span aria-hidden="true">✓</span>}
                </button>
                {hasChildren && (
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-label={`Toggle ${cat.name} subcategories`}
                    onClick={() => toggleGroup(cat.id)}
                    className="sd-compact flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)]"
                  >
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-90' : ''}`}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </button>
                )}
              </div>
            );
          })}
        </fieldset>
      )}

      {brands.length > 0 && (
        <fieldset className="space-y-1 border-t border-[var(--brand-border)] pt-3">
          <legend className="text-xs font-semibold text-[var(--brand-muted)] mb-1">Brands</legend>
          <button type="button" aria-pressed={!selectedBrand} onClick={() => onSelectBrand('')} className={`${optCls(!selectedBrand)} w-full`}>
            <span>All brands</span>{!selectedBrand && <span aria-hidden="true">✓</span>}
          </button>
          {brands.map((b) => {
            const active = selectedBrand === b.slug;
            return <button key={b.id} type="button" aria-pressed={active} onClick={() => onSelectBrand(active ? '' : b.slug)} className={`${optCls(active)} w-full`}><span className="truncate">{b.name}</span>{active && <span aria-hidden="true">✓</span>}</button>;
          })}
        </fieldset>
      )}

      {facets.length > 0 && (
        <div className="space-y-3 border-t border-[var(--brand-border)] pt-3">
          {facets.slice(0, 8).map((facet, idx) => {
            const selected = activeSpecs[facet.slug] || [];
            return (
              <details key={facet.slug} open={idx < 3 || selected.length > 0} className="group">
                <summary className="sd-compact flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-[var(--brand-muted)] hover:text-[var(--brand-text)] [&::-webkit-details-marker]:hidden">
                  <span className="truncate">{facet.name}{selected.length > 0 ? ` (${selected.length})` : ''}</span>
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </summary>
                <div className="mt-1 space-y-0.5">
                  {facet.values.map((opt) => {
                    const active = selected.includes(opt.value);
                    return (
                      <button key={opt.value} type="button" aria-pressed={active} onClick={() => onToggleSpec(facet.slug, opt.value)} className={`${optCls(active)} w-full`}>
                        <span className="min-w-0 truncate">{opt.label}</span>
                        <span className="flex shrink-0 items-center gap-1.5"><span className="tabular-nums text-[11px] font-normal text-[var(--brand-muted)]">{opt.count}</span>{active && <span aria-hidden="true">✓</span>}</span>
                      </button>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
