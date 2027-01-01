'use client';

import type { PublicAttributeFacet, QuoteCategoryResponse, SpecFilterMap } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { QuoteFacetPanel } from './QuoteFacetPanel';

interface QuoteFilterDialogProps {
  open: boolean;
  onClose: () => void;
  categories: QuoteCategoryResponse[];
  brands: Array<{ id: string; name: string; slug: string }>;
  facets: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  activeSpecs: SpecFilterMap;
  activeFilterCount: number;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
  onToggleSpec: (key: string, value: string) => void;
  onClearAll: () => void;
}

/** Adaptive modal filter sheet for mobile and tablet viewports. */
export function QuoteFilterDialog({
  open, onClose, categories, brands, facets, selectedCategory, selectedBrand,
  activeSpecs, activeFilterCount, onSelectCategory, onSelectBrand, onToggleSpec, onClearAll,
}: QuoteFilterDialogProps) {
  return (
    <ModalDialog open={open} onClose={onClose} title="Filters">
      <QuoteFacetPanel
        categories={categories} brands={brands} facets={facets} showHeader={false}
        selectedCategory={selectedCategory} selectedBrand={selectedBrand} activeSpecs={activeSpecs}
        onSelectCategory={(slug) => { onSelectCategory(slug); onClose(); }}
        onSelectBrand={(slug) => { onSelectBrand(slug); onClose(); }}
        onToggleSpec={onToggleSpec} onClearAll={onClearAll}
      />
      <div className="mt-4 flex justify-end gap-2 border-t border-[var(--brand-border)] pt-3">
        {activeFilterCount > 0 && <Button type="button" size="sm" variant="ghost" onClick={onClearAll}>Clear All</Button>}
        <Button type="button" size="sm" variant="primary" onClick={onClose}>Done</Button>
      </div>
    </ModalDialog>
  );
}
