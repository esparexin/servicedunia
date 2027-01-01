'use client';

import {
  formatSpecificationLabel,
  formatSpecificationValue,
  type PublicAttributeFacet,
  type QuoteCategoryResponse,
  type SpecFilterMap,
} from '@servicedunia/contracts';

interface QuoteActiveFiltersBarProps {
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  facets: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs: SpecFilterMap;
  query: string;
  onClearCategory: () => void;
  onClearBrand: () => void;
  onClearSpec: (slug: string, value: string) => void;
  onClearQuery: () => void;
  onClearAll: () => void;
}

interface ChipItem {
  key: string;
  label: string;
  ariaLabel: string;
  onClear: () => void;
}

/** SmartQuote-style dismissible filter chips rendered only when filters or search are active. */
export function QuoteActiveFiltersBar({
  categories,
  brands,
  facets,
  selectedCategory,
  selectedBrand,
  selectedSpecs,
  query,
  onClearCategory,
  onClearBrand,
  onClearSpec,
  onClearQuery,
  onClearAll,
}: QuoteActiveFiltersBarProps) {
  const chips: ChipItem[] = [];

  if (selectedCategory && categories.length > 1) {
    const label = categories.find((c) => c.slug === selectedCategory)?.name ?? selectedCategory;
    chips.push({ key: 'cat', label, ariaLabel: `Remove category filter: ${label}`, onClear: onClearCategory });
  }
  if (selectedBrand) {
    const label = brands.find((b) => b.slug === selectedBrand)?.name ?? selectedBrand;
    chips.push({ key: 'brand', label, ariaLabel: `Remove brand filter: ${label}`, onClear: onClearBrand });
  }
  for (const [slug, values] of Object.entries(selectedSpecs)) {
    const facet = facets.find((f) => f.slug === slug);
    const attrName = facet?.name ?? formatSpecificationLabel(slug);
    for (const value of values) {
      const valLabel = facet?.values.find((v) => v.value === value)?.label ?? formatSpecificationValue(slug, value) ?? value;
      chips.push({
        key: `spec-${slug}-${value}`,
        label: `${attrName}: ${valLabel}`,
        ariaLabel: `Remove ${attrName} filter: ${valLabel}`,
        onClear: () => onClearSpec(slug, value),
      });
    }
  }
  if (query.trim()) {
    chips.push({ key: 'query', label: `Search: ${query.trim()}`, ariaLabel: `Remove search: ${query.trim()}`, onClear: onClearQuery });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onClear}
          aria-label={chip.ariaLabel}
          className="sd-compact inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--brand-primary-light)] px-2.5 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/15"
        >
          <span>{chip.label}</span>
          <span aria-hidden="true">&times;</span>
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="sd-compact inline-flex min-h-[36px] items-center px-2 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
