'use client';

import { useId, useState } from 'react';
import { partitionSpecificationRows, type FormattedSpecRow } from '@servicedunia/contracts';

function SpecDefinitionList({ id, className, rows }: { id?: string; className?: string; rows: FormattedSpecRow[] }) {
  return (
    <dl id={id} className={`divide-y divide-[var(--brand-border-subtle)] border-t border-[var(--brand-border-subtle)] text-xs sm:text-sm ${className || ''}`}>
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-3 py-1.5">
          <dt className="text-[var(--brand-muted)]">{row.label}</dt>
          <dd className="font-semibold text-[var(--brand-text)]">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function GroupedSpecContent({ rows }: { rows: FormattedSpecRow[] }) {
  const groups = Array.from(
    rows.reduce((map, row) => {
      const grp = row.displayGroup || 'Other Details';
      return map.set(grp, [...(map.get(grp) ?? []), row]);
    }, new Map<string, FormattedSpecRow[]>()),
  );
  if (groups.length <= 1) return <SpecDefinitionList className="mt-1.5" rows={rows} />;
  return (
    <div className="mt-1.5 space-y-3">
      {groups.map(([groupName, groupRows]) => (
        <div key={groupName} className="space-y-1">
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">{groupName}</h3>
          <SpecDefinitionList rows={groupRows} />
        </div>
      ))}
    </div>
  );
}

/** Compact, customer-friendly specification view with expandable technical details. */
export function QuoteProductSpecsSection({ rows, features }: { rows: FormattedSpecRow[]; features?: string[] }) {
  const [specsOpen, setSpecsOpen] = useState(false);
  const headingId = useId();
  const specsListId = useId();
  const cleanFeatures = (features || []).filter((f) => f.trim().length > 0);
  const { basic, technical } = partitionSpecificationRows(rows);
  const primaryRows = basic.length > 0 ? basic : technical;
  const secondaryRows = basic.length > 0 ? technical : [];

  return (
    <div className="space-y-2.5">
      {cleanFeatures.length > 0 && (
        <section aria-label="Key features" className="border-t border-[var(--brand-border-subtle)] pt-2.5 space-y-1">
          <h2 className="text-xs font-bold text-[var(--brand-muted)]">Key Features</h2>
          <ul className="list-disc pl-4 space-y-0.5 text-xs sm:text-sm text-[var(--brand-text)]">
            {cleanFeatures.map((feat, idx) => <li key={`${idx}-${feat}`}>{feat}</li>)}
          </ul>
        </section>
      )}
      <section aria-labelledby={headingId} className="border-t border-[var(--brand-border-subtle)] pt-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 id={headingId} className="text-xs font-bold text-[var(--brand-muted)]">
            Specifications {rows.length > 0 && <span className="md:hidden font-normal tabular-nums">({primaryRows.length})</span>}
          </h2>
          {rows.length > 0 && (
            <button
              type="button" onClick={() => setSpecsOpen((v) => !v)} aria-expanded={specsOpen} aria-controls={specsListId}
              className="sd-compact md:hidden inline-flex min-h-[40px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[var(--brand-primary)] hover:bg-[var(--brand-primary-light)]"
            >
              <span>{specsOpen ? 'Close' : 'Expand'}</span>
              <span aria-hidden="true">{specsOpen ? '−' : '+'}</span>
            </button>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="text-xs text-[var(--brand-muted)]">Detailed specifications are confirmed on quotation request.</p>
        ) : (
          <>
            <SpecDefinitionList id={specsListId} className={specsOpen ? 'block' : 'hidden md:block'} rows={primaryRows} />
            {secondaryRows.length > 0 && (
              <details className="rounded-lg bg-[var(--brand-surface-subtle)] px-2.5 py-1.5">
                <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--brand-text)] min-h-[32px] flex items-center justify-between">
                  <span>Technical Details ({secondaryRows.length})</span>
                </summary>
                <GroupedSpecContent rows={secondaryRows} />
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
