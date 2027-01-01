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
  onApplyFilters: (next: { category: string; brand: string; specs: SpecFilterMap }) => void;
  onClearAll: () => void;
}

function QuoteFilterSheet({
  onClose, categories, brands, facets, selectedCategory, selectedBrand, activeSpecs, onApplyFilters, onClearAll,
}: Omit<QuoteFilterDialogProps, 'open'>) {
  const titleId = useId();
  const swipeStartY = useRef<number | null>(null);
  const { dialogRef, handleClose, handleBackdropPointerDown } = useModalDialog(true, onClose);
  const [draftCat, setDraftCat] = useState(selectedCategory);
  const [draftBrand, setDraftBrand] = useState(selectedBrand);
  const [draftSpecs, setDraftSpecs] = useState<SpecFilterMap>(activeSpecs);

  const draftCount = (categories.length > 1 && draftCat ? 1 : 0) + (draftBrand ? 1 : 0) + Object.values(draftSpecs).reduce((s, l) => s + l.length, 0);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      onPointerDown={handleBackdropPointerDown}
      className="fixed inset-x-0 bottom-0 top-6 m-0 h-[calc(100dvh-1.5rem)] max-h-none w-full max-w-none rounded-t-2xl border-t border-[var(--brand-border)] bg-white p-0 text-[var(--brand-text)] shadow-2xl backdrop:bg-slate-900/45 md:inset-auto md:m-auto md:h-auto md:max-h-[82dvh] md:max-w-lg md:rounded-2xl md:border"
    >
      <div className="flex h-full flex-col overflow-hidden">
        <div
          onTouchStart={(e) => { swipeStartY.current = e.touches[0]?.clientY ?? null; }}
          onTouchEnd={(e) => {
            const start = swipeStartY.current;
            const end = e.changedTouches[0]?.clientY;
            swipeStartY.current = null;
            if (start !== null && end !== undefined && end - start > 64) onClose();
          }}
          className="shrink-0 border-b border-[var(--brand-border)] px-4 pt-2 pb-2.5"
        >
          <span aria-hidden="true" className="mx-auto mb-2 block h-1 w-10 rounded-full bg-slate-300 md:hidden" />
          <div className="flex items-center justify-between gap-2">
            <h2 id={titleId} className="text-base font-semibold text-[var(--brand-text)]">
              Filters{draftCount > 0 ? ` (${draftCount})` : ''}
            </h2>
            <button type="button" onClick={onClose} aria-label="Close Filters" className="sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)]">
              <CloseIcon className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
          <QuoteFacetPanel
            categories={categories} brands={brands} facets={facets} showHeader={false}
            selectedCategory={draftCat} selectedBrand={draftBrand} activeSpecs={draftSpecs}
            onSelectCategory={(slug) => { setDraftCat(slug); setDraftBrand(''); }}
            onSelectBrand={setDraftBrand}
            onToggleSpec={(k, v) => setDraftSpecs((prev) => toggleSpecFilterValue(prev, k, v))}
            onClearAll={() => { setDraftCat(''); setDraftBrand(''); setDraftSpecs({}); }}
          />
        </div>

        <div className="shrink-0 flex items-center gap-2.5 border-t border-[var(--brand-border)] bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))]">
          {draftCount > 0 && (
            <Button type="button" variant="outline" onClick={() => { setDraftCat(''); setDraftBrand(''); setDraftSpecs({}); onClearAll(); onClose(); }}>
              Clear All
            </Button>
          )}
          <Button type="button" variant="primary" className="flex-1" onClick={() => { onApplyFilters({ category: draftCat, brand: draftBrand, specs: draftSpecs }); onClose(); }}>
            Apply Filters
          </Button>
        </div>
      </div>
    </dialog>
  );
}

/** Swipe-up full-height mobile filter sheet with sticky header and fixed Apply CTA. */
export function QuoteFilterDialog(props: QuoteFilterDialogProps) {
  if (!props.open) return null;
  return <QuoteFilterSheet {...props} />;
}
