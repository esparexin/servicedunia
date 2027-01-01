'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { toggleSpecFilterValue, type PublicAttributeFacet, type QuoteCategoryResponse, type SpecFilterMap } from '@servicedunia/contracts';
import { useModalDialog } from '@/hooks/useModalDialog';
import { usePullDownBack } from '@/hooks/usePullDownBack';
import { setMobileFiltersOpen } from '@/lib/quote-catalogue-state';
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

/** Dedicated full-screen mobile filter interface (and desktop modal) with pinned Apply CTA. */
export function QuoteFilterDialog({
  open, onClose, categories, brands, facets, selectedCategory, selectedBrand, activeSpecs, onApply,
}: QuoteFilterDialogProps) {
  const titleId = useId();
  const { dialogRef, handleClose, handleBackdropPointerDown } = useModalDialog(open, onClose);
  const sheetRef = useRef<HTMLDivElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<{ categorySlug: string; brandSlug: string; specFilters: SpecFilterMap } | null>(null);

  useEffect(() => {
    setMobileFiltersOpen(open);
    if (!open || typeof document === 'undefined') return () => setMobileFiltersOpen(false);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      setMobileFiltersOpen(false);
    };
  }, [open]);

  const curCat = draft ? draft.categorySlug : selectedCategory;
  const curBrand = draft ? draft.brandSlug : selectedBrand;
  const curSpecs = draft ? draft.specFilters : activeSpecs;
  const hasAny = Boolean(curCat || curBrand || Object.keys(curSpecs).length > 0);
  const finishClose = useCallback(() => { setDraft(null); onClose(); }, [onClose]);

  usePullDownBack(sheetRef, finishClose, open, () => scrollBodyRef.current?.scrollTop ?? 0);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => { setDraft(null); handleClose(); }}
      onPointerDown={(e) => { if (e.target === dialogRef.current) setDraft(null); handleBackdropPointerDown(e); }}
      className="sd-dialog fixed inset-0 m-0 h-dvh w-screen max-h-none max-w-none overflow-hidden rounded-none border-0 bg-white p-0 md:inset-auto md:m-auto md:h-auto md:max-h-[82dvh] md:w-full md:max-w-lg md:rounded-2xl md:border md:border-[var(--brand-border)]"
    >
      <div ref={sheetRef} className="flex h-full w-full flex-col overflow-hidden bg-white md:max-h-[82dvh]">
        <header className="shrink-0 flex items-center justify-between gap-2 border-b border-[var(--brand-border)] bg-white px-4 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-3 md:pt-3">
          <h2 id={titleId} className="text-base font-bold text-[var(--brand-text)]">Filters</h2>
          <div className="flex items-center gap-1.5">
            {hasAny && (
              <button
                type="button"
                onClick={() => setDraft({ categorySlug: '', brandSlug: '', specFilters: {} })}
                className="sd-compact px-2.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={finishClose}
              aria-label="Close filters"
              className="sd-compact flex h-9 w-9 items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)]"
            >
              <CloseIcon className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </header>

        <div ref={scrollBodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-3 pb-6">
          <QuoteFacetPanel
            categories={categories} brands={brands} facets={facets} showHeader={false}
            selectedCategory={curCat} selectedBrand={curBrand} activeSpecs={curSpecs}
            onSelectCategory={(slug) => setDraft({ categorySlug: slug, brandSlug: curBrand, specFilters: curSpecs })}
            onSelectBrand={(slug) => setDraft({ categorySlug: curCat, brandSlug: slug, specFilters: curSpecs })}
            onToggleSpec={(k, v) => setDraft({ categorySlug: curCat, brandSlug: curBrand, specFilters: toggleSpecFilterValue(curSpecs, k, v) })}
            onClearAll={() => setDraft({ categorySlug: '', brandSlug: '', specFilters: {} })}
          />
        </div>

        <div className="shrink-0 border-t border-[var(--brand-border)] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
          <Button
            type="button"
            variant="primary"
            className="w-full"
            onClick={() => {
              onApply({ categorySlug: curCat, brandSlug: curBrand, specFilters: curSpecs });
              setDraft(null);
              onClose();
            }}
          >
            Apply Filters
          </Button>
        </div>
      </div>
    </dialog>
  );
}
