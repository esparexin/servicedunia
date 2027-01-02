'use client';

import { useId, useState } from 'react';

interface SpecRow {
  key: string;
  label: string;
  value: string;
}

/** Product key highlights and specifications list: expanded on desktop, collapsible on mobile. */
export function QuoteProductSpecsSection({ rows, features }: { rows: SpecRow[]; features?: string[] }) {
  const [specsOpen, setSpecsOpen] = useState(false);
  const headingId = useId();
  const specsListId = useId();
  const cleanFeatures = (features || []).filter((f) => f.trim().length > 0);

  if (rows.length === 0 && cleanFeatures.length === 0) return null;

  return (
    <div className="space-y-3">
      {cleanFeatures.length > 0 && (
        <section aria-label="Key features" className="border-t border-[var(--brand-border)] pt-3 space-y-1.5">
          <h2 className="text-xs font-bold text-[var(--brand-muted)]">Key Features</h2>
          <ul className="list-disc pl-4 space-y-1 text-xs sm:text-sm text-[var(--brand-text)]">
            {cleanFeatures.map((feat, idx) => (
              <li key={`${idx}-${feat}`}>{feat}</li>
            ))}
          </ul>
        </section>
      )}
      {rows.length > 0 && (
        <section aria-labelledby={headingId} className="border-t border-[var(--brand-border)] pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 id={headingId} className="text-xs font-bold text-[var(--brand-muted)]">
              Specifications <span className="md:hidden font-normal tabular-nums">({rows.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => setSpecsOpen((v) => !v)}
              aria-expanded={specsOpen}
              aria-controls={specsListId}
              className="sd-compact md:hidden inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]"
            >
              <span>{specsOpen ? 'Close' : 'Expand'}</span>
              <span aria-hidden="true">{specsOpen ? '−' : '+'}</span>
            </button>
          </div>
          <dl
            id={specsListId}
            className={`${specsOpen ? 'block' : 'hidden md:block'} divide-y divide-[var(--brand-border-subtle)] border-t border-[var(--brand-border-subtle)] text-xs sm:text-sm`}
          >
            {rows.map((row) => (
              <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-2">
                <dt className="text-[var(--brand-muted)]">{row.label}</dt>
                <dd className="font-semibold text-[var(--brand-text)]">{row.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
