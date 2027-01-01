'use client';

import type { PublicAttributeFacet, SpecFilterMap } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';

interface QuoteFacetPanelProps {
  facets: PublicAttributeFacet[];
  activeSpecs: SpecFilterMap;
  onToggleSpec: (key: string, value: string) => void;
  onClearAll: () => void;
}

export function QuoteFacetPanel({ facets, activeSpecs, onToggleSpec, onClearAll }: QuoteFacetPanelProps) {
  const activeCount = Object.values(activeSpecs).reduce((acc, list) => acc + list.length, 0);
  if (facets.length === 0 && activeCount === 0) return null;

  return (
    <aside aria-label="Technical specification filters" className="border-t sm:border border-[var(--brand-border)] sm:rounded-xl bg-white p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">
          Specifications {activeCount > 0 ? `(${activeCount})` : ''}
        </h2>
        {activeCount > 0 && (
          <Button type="button" size="sm" variant="ghost" onClick={onClearAll}>
            Clear all
          </Button>
        )}
      </div>
      <div className="divide-y divide-[var(--brand-border-subtle)] space-y-2.5">
        {facets.slice(0, 8).map((facet) => {
          const selected = activeSpecs[facet.slug] || [];
          return (
            <fieldset key={facet.slug} className="pt-2.5 first:pt-0 space-y-1.5">
              <legend className="text-xs font-semibold text-[var(--brand-text)] mb-1">
                {facet.name}
              </legend>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                {facet.values.map((opt) => {
                  const checked = selected.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center justify-between gap-2 text-xs text-[var(--brand-text)] cursor-pointer py-0.5"
                    >
                      <span className="inline-flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => onToggleSpec(facet.slug, opt.value)}
                          className="w-4 h-4 shrink-0 rounded border-[var(--brand-border-strong)]"
                        />
                        <span className="truncate">{opt.label}</span>
                      </span>
                      <span className="text-[11px] text-[var(--brand-muted)] tabular-nums shrink-0">{opt.count}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          );
        })}
      </div>
    </aside>
  );
}
