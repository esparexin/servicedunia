'use client';

import type { QuoteCategoryResponse } from '@servicedunia/contracts';

interface QuoteSubcategoryBarProps {
  categories: QuoteCategoryResponse[];
  selectedCategorySlug: string;
  onSelectCategory: (slug: string) => void;
}

/** Displays parent back-link and child/sibling subcategory chips inside category listings. */
export function QuoteSubcategoryBar({
  categories,
  selectedCategorySlug,
  onSelectCategory,
}: QuoteSubcategoryBarProps) {
  const selected = categories.find((c) => c.slug === selectedCategorySlug);
  if (!selected) return null;

  const parent = selected.parentId ? categories.find((c) => c.id === selected.parentId) : undefined;
  const branchParent = parent ?? selected;
  const children = categories.filter((c) => c.parentId === branchParent.id);
  if (children.length === 0) return null;

  const chipCls = (active: boolean) =>
    `sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-semibold'
        : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]'
    }`;

  return (
    <nav aria-label="Subcategories" className="sd-pill-track py-0.5">
      <button
        type="button"
        aria-pressed={selected.id === branchParent.id}
        onClick={() => onSelectCategory(branchParent.slug)}
        className={chipCls(selected.id === branchParent.id)}
      >
        <span>All {branchParent.name}</span>
        {typeof branchParent.productCount === 'number' && (
          <span className="tabular-nums text-[11px] opacity-80">({branchParent.productCount})</span>
        )}
      </button>
      {children.map((child) => {
        const active = child.id === selected.id;
        return (
          <button
            key={child.id}
            type="button"
            aria-pressed={active}
            onClick={() => onSelectCategory(child.slug)}
            className={chipCls(active)}
          >
            <span>{child.name}</span>
            {typeof child.productCount === 'number' && (
              <span className="tabular-nums text-[11px] opacity-80">({child.productCount})</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
