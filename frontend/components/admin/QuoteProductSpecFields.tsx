'use client';

import { useEffect, useState } from 'react';
import {
  formatSpecificationLabel,
  formatSpecificationValue,
  inspectSpecificationCompatibility,
  isFieldVisiblySatisfied,
  type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import { resolveAdminProductForm } from '@/lib/quote-master-api';
import { Button } from '@/components/ui/Button';
import { QuoteProductSpecInput } from './QuoteProductSpecInput';

function renderFieldGroups(
  list: ResolvedProductFieldDto[],
  specifications: Record<string, unknown>,
  onSetSpec: (slug: string, val: unknown) => void,
) {
  const groups = Array.from(
    list.reduce((map, field) => {
      const grp = field.displayGroup || 'General';
      return map.set(grp, [...(map.get(grp) ?? []), field]);
    }, new Map<string, ResolvedProductFieldDto[]>()),
  );
  if (groups.length <= 1) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {list.map((field) => (
          <QuoteProductSpecInput key={field.slug} field={field} val={specifications[field.slug]} onSetSpec={onSetSpec} />
        ))}
      </div>
    );
  }
  return (
    <div className="space-y-4">
      {groups.map(([groupName, groupFields]) => (
        <fieldset key={groupName} className="space-y-2 border-t border-[var(--brand-border-subtle)] pt-3 first:border-t-0 first:pt-0">
          <legend className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">{groupName}</legend>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {groupFields.map((field) => (
              <QuoteProductSpecInput key={field.slug} field={field} val={specifications[field.slug]} onSetSpec={onSetSpec} />
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}

export function QuoteProductSpecFields({
  token,
  categoryIds,
  templateId,
  preloadedFields,
  autoDeterminedSlugs = [],
  specifications,
  onChange,
}: {
  token: string;
  categoryIds: string[];
  templateId?: string | null;
  preloadedFields?: ResolvedProductFieldDto[];
  autoDeterminedSlugs?: string[];
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const [fetchedFields, setFetchedFields] = useState<ResolvedProductFieldDto[]>([]);
  const catKey = categoryIds.join(',');

  useEffect(() => {
    if (preloadedFields || !token || (!catKey && !templateId)) return;
    const controller = new AbortController();
    resolveAdminProductForm(token, catKey ? catKey.split(',') : [], templateId, controller.signal)
      .then((res) => !controller.signal.aborted && setFetchedFields(res.fields || []))
      .catch(() => {});
    return () => controller.abort();
  }, [preloadedFields, token, catKey, templateId]);

  const fields = preloadedFields ?? fetchedFields;
  const bySlug = new Map(fields.map((f) => [f.slug, f]));
  const autoSet = new Set(autoDeterminedSlugs);
  const autoItems = fields.filter((f) => autoSet.has(f.slug) && specifications[f.slug] !== undefined);
  const visible = fields.filter((f) => !autoSet.has(f.slug) && isFieldVisiblySatisfied(f, bySlug, specifications));
  const { incompatibleKeys } = inspectSpecificationCompatibility(specifications, fields);

  if (visible.length === 0 && autoItems.length === 0) {
    return (
      <p className="text-xs text-[var(--brand-muted)]">
        Select a category or form template above to load dynamic technical specification fields.
      </p>
    );
  }

  const setSpec = (slug: string, val: unknown) => onChange({ ...specifications, [slug]: val });
  const clearIncompatible = () => {
    const next = { ...specifications };
    for (const k of incompatibleKeys) delete next[k];
    onChange(next);
  };

  const essential = visible.filter((f) => f.section !== 'additional');
  const additional = visible.filter((f) => f.section === 'additional');

  return (
    <div className="space-y-4">
      {autoItems.length > 0 && (
        <div className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] px-3 py-2 text-xs text-[var(--brand-text)]">
          <span className="font-semibold text-[var(--brand-muted)]">Resolved by category: </span>
          {autoItems.map((f, idx) => {
            const optMap = new Map(f.options.map((o) => [o.value, o.label]));
            const text = formatSpecificationValue(f.slug, specifications[f.slug], { unitSymbol: f.unitSymbol, optionLabels: optMap });
            return <span key={f.slug}>{idx > 0 ? ' · ' : ''}{f.name}: <strong>{text}</strong></span>;
          })}
        </div>
      )}

      {incompatibleKeys.length > 0 && (
        <div role="status" className="rounded-lg border border-[var(--brand-warning-border)] bg-[var(--brand-warning-bg)] p-3 text-xs text-[var(--brand-warning)] flex flex-wrap items-center justify-between gap-2">
          <p>
            Stored specifications no longer match the active category/condition rules:{' '}
            <strong>{incompatibleKeys.map((k) => bySlug.get(k)?.name || formatSpecificationLabel(k)).join(', ')}</strong>.
          </p>
          <Button type="button" size="sm" variant="secondary" onClick={clearIncompatible}>
            Clear Incompatible Values
          </Button>
        </div>
      )}

      {essential.length > 0 && renderFieldGroups(essential, specifications, setSpec)}

      {additional.length > 0 && (
        <details className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] p-3">
          <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--brand-text)]">
            Technical &amp; Additional Specifications ({additional.length})
          </summary>
          <div className="mt-3">{renderFieldGroups(additional, specifications, setSpec)}</div>
        </details>
      )}
    </div>
  );
}
