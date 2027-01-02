'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import type { AdminQuoteProductListItem, AutofillSuggestion } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface SmartAutofillControls {
  suggestions: readonly AutofillSuggestion[];
  newCount: number;
  conflictCount: number;
  ambiguousCount: number;
  duplicates: readonly AdminQuoteProductListItem[];
  applyAllNew: () => void;
  applySingle: (item: AutofillSuggestion, overrideValue?: string | number) => void;
  dismiss: (key: string) => void;
}

export function QuoteProductAutofillBar({ autofill }: { autofill: SmartAutofillControls }) {
  const { suggestions, newCount, conflictCount, ambiguousCount, duplicates, applyAllNew, applySingle, dismiss } = autofill;
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  if (suggestions.length === 0 && duplicates.length === 0) return null;

  return (
    <section
      aria-label="Smart Product Autofill"
      className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] p-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-bold text-[var(--brand-text)]">Smart Autofill</span>
          {newCount > 0 && <StatusBadge tone="info">{newCount} detected</StatusBadge>}
          {conflictCount > 0 && <StatusBadge tone="warning">{conflictCount} conflict</StatusBadge>}
          {ambiguousCount > 0 && <StatusBadge tone="neutral">{ambiguousCount} ambiguous</StatusBadge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {newCount > 0 && (
            <Button type="button" size="sm" variant="accent" onClick={applyAllNew}>
              Apply {newCount} Non-Conflicting
            </Button>
          )}
          {suggestions.length > 0 && (
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setExpanded((v) => !v)}
              className="sd-compact inline-flex min-h-[36px] items-center rounded-lg border border-[var(--brand-border)] bg-white px-2.5 text-xs font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)]"
            >
              {expanded ? 'Hide Suggestions' : `Review (${suggestions.length})`}
            </button>
          )}
        </div>
      </div>

      {duplicates.length > 0 && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 space-y-1">
          <p className="font-semibold">Possible existing matches found ({duplicates.length}):</p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {duplicates.slice(0, 4).map((dup) => (
              <li key={dup.id}>
                <Link href={`/admin/quote-products/${dup.id}`} className="underline font-medium hover:text-[var(--brand-primary)]">
                  {dup.name}
                </Link>
                <span className="text-[11px] text-amber-800"> ({dup.model || dup.slug} · {dup.status})</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {expanded && suggestions.length > 0 && (
        <ul id={panelId} className="divide-y divide-[var(--brand-border-subtle)] rounded-lg border border-[var(--brand-border)] bg-white">
          {suggestions.map((item) => (
            <li key={item.key} className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-[var(--brand-text)]">{item.label}:</span>
                  <span className="font-mono font-bold text-[var(--brand-primary)]">{item.displayValue}</span>
                  {item.status === 'conflict' && (
                    <span className="text-[11px] text-amber-700">(Current: {item.currentDisplayValue})</span>
                  )}
                </div>
                <p className="text-[11px] text-[var(--brand-muted)] truncate">Matched: &ldquo;{item.evidence}&rdquo;</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {item.status === 'ambiguous' && item.candidates ? (
                  item.candidates.map((cand) => (
                    <Button key={String(cand.value)} type="button" size="sm" variant="secondary" onClick={() => applySingle(item, cand.value)}>
                      Use {cand.label}
                    </Button>
                  ))
                ) : (
                  <Button type="button" size="sm" variant={item.status === 'conflict' ? 'secondary' : 'outline'} onClick={() => applySingle(item)}>
                    {item.status === 'conflict' ? 'Replace' : 'Apply'}
                  </Button>
                )}
                <button
                  type="button"
                  onClick={() => dismiss(item.key)}
                  aria-label={`Dismiss ${item.label} suggestion`}
                  className="sd-compact inline-flex min-h-[34px] items-center px-2 text-[11px] font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)]"
                >
                  Dismiss
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
