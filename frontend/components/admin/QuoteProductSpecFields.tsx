'use client';

import { useEffect, useState } from 'react';
import {
  hasSpecValue,
  isFieldVisiblySatisfied,
  type ResolvedProductFieldDto,
} from '@servicedunia/contracts';
import { resolveAdminProductForm } from '@/lib/quote-master-api';
import { QuoteProductSpecInput } from './QuoteProductSpecInput';

export function QuoteProductSpecFields({
  token,
  categoryIds,
  templateId,
  preloadedFields,
  specifications,
  onChange,
}: {
  token: string;
  categoryIds: string[];
  templateId?: string | null;
  preloadedFields?: ResolvedProductFieldDto[];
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
  const visible = fields.filter((f) => isFieldVisiblySatisfied(f, bySlug, specifications));

  if (visible.length === 0) {
    return (
      <p className="text-xs text-[var(--brand-muted)]">
        Select a category or form template above to load dynamic technical specification fields.
      </p>
    );
  }

  const setSpec = (slug: string, val: unknown) => onChange({ ...specifications, [slug]: val });
  const essential = visible.filter((f) => f.section !== 'additional');
  const additional = visible.filter((f) => f.section === 'additional');
  const hasFilledAdditional = additional.some((f) => hasSpecValue(specifications[f.slug]));

  return (
    <div className="space-y-4">
      {essential.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {essential.map((field) => (
            <QuoteProductSpecInput key={field.slug} field={field} val={specifications[field.slug]} onSetSpec={setSpec} />
          ))}
        </div>
      )}
      {additional.length > 0 && (
        <details open={hasFilledAdditional} className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface-subtle)] p-3">
          <summary className="cursor-pointer select-none text-xs font-semibold text-[var(--brand-text)]">
            Technical &amp; Additional Specifications ({additional.length})
          </summary>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {additional.map((field) => (
              <QuoteProductSpecInput key={field.slug} field={field} val={specifications[field.slug]} onSetSpec={setSpec} />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
