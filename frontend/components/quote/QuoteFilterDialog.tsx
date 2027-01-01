'use client';

import { useId, useRef, useState } from 'react';
import { toggleSpecFilterValue, type PublicAttributeFacet, type QuoteCategoryResponse, type SpecFilterMap } from '@servicedunia/contracts';
import { useModalDialog } from '@/hooks/useModalDialog';
import { Button } from '@/components/ui/Button';
import { CloseIcon } from '@/components/ui/Icons';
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
  onApply: (next: { categorySlug: string; brandSlug: string; specFilters: SpecFilterMap }) => void;
}

/** Full-width swipe-up mobile filter sheet (and desktop modal) with pinned bottom Clear & Apply CTAs. */
export function QuoteFilterDialog({
  open, onClose, categories, brands, facets, selectedCategory, selectedBrand, activeSpecs, onApply,
}: QuoteFilterDialogProps) {
  const titleId = useId();
  const { dialogRef, handleClose, handleBackdropPointerDown } = useModalDialog(open, onClose);
  const swipeStartY = useRef<number | null>(null);
  const [draft, setDraft] = useState<{ categorySlug: string; brandSlug: string; specFilters: SpecFilterMap } | null>(null);

  const curCat = draft ? draft.categorySlug : selectedCategory;
  const curBrand = draft ? draft.brandSlug : selectedBrand;
  const curSpecs = draft ? draft.specFilters : activeSpecs;
  const hasAny = Boolean(curCat || curBrand || Object.keys(curSpecs).length > 0);
  const finishClose = () => { setDraft(null); onClose(); };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => { setDraft(null); handleClose(); }}
      onPointerDown={(e) => { if (e.target === dialogRef.current) setDraft(null); handleBackdropPointerDown(e); }}
      className="sd-dialog fixed inset-x-0 bottom-0 top-10 m-0 flex h-[calc(100dvh-2.5rem)] max-h-none w-full max-w-none flex-col overflow-hidden rounded-t-2xl border-t border-[var(--brand-border)] bg-white p-0 md:inset-auto md:m-auto md:h-auto md:max-h-[82dvh] md:max-w-lg md:rounded-2xl md:border"
    >
      <div
        onTouchStart={(e) => { swipeStartY.current = e.touches[0]?.clientY ?? null; }}
        onTouchEnd={(e) => {
          const endY = e.changedTouches[0]?.clientY;
          const start = swipeStartY.current;
          swipeStartY.current = null;
          if (start !== null && endY !== undefined && endY - start > 64) finishClose();
        }}
        className="shrink-0 border-b border-[var(--brand-border)] bg-white px-4 pt-2.5 pb-3"
      >
        <div aria-hidden="true" className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300 md:hidden" />
        <div className="flex items-center justify-between gap-2">
          <h2 id={titleId} className="text-base font-bold text-[var(--brand-text)]">Filters</h2>
          <button type="button" onClick={finishClose} aria-label="Close filters" className="sd-compact flex h-9 w-9 items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]">
            <CloseIcon className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <QuoteFacetPanel
          categories={categories} brands={brands} facets={facets} showHeader={false}
          selectedCategory={curCat} selectedBrand={curBrand} activeSpecs={curSpecs}
          onSelectCategory={(slug) => setDraft({ categorySlug: slug, brandSlug: curBrand, specFilters: curSpecs })}
          onSelectBrand={(slug) => setDraft({ categorySlug: curCat, brandSlug: slug, specFilters: curSpecs })}
          onToggleSpec={(k, v) => setDraft({ categorySlug: curCat, brandSlug: curBrand, specFilters: toggleSpecFilterValue(curSpecs, k, v) })}
          onClearAll={() => setDraft({ categorySlug: '', brandSlug: '', specFilters: {} })}
        />
      </div>

      <div className="shrink-0 flex items-center gap-2.5 border-t border-[var(--brand-border)] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
        {hasAny && (
          <Button type="button" variant="outline" className="flex-1 md:flex-initial" onClick={() => setDraft({ categorySlug: '', brandSlug: '', specFilters: {} })}>
            Clear All
          </Button>
        )}
        <Button type="button" variant="primary" className="flex-1" onClick={() => { onApply({ categorySlug: curCat, brandSlug: curBrand, specFilters: curSpecs }); setDraft(null); onClose(); }}>
          Apply Filters
        </Button>
      </div>
    </dialog>
  );
}
