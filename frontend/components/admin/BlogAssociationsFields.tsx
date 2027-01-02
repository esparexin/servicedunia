'use client';

import { useState } from 'react';
import { DEFAULT_SYMPTOM_CATALOG } from '@servicedunia/contracts';
import { adminGetBlogs, adminGetServices, type Blog, type Service } from '@/lib/api';
import { adminListBrands, adminListModels } from '@/lib/operations-api';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { AssociationPickerField } from '@/components/ui/AssociationPickerField';
import { parseCsvTokens, type BlogFormValues } from './blogFormHelpers';

const EMPTY_REFS = {
  brands: [] as Array<{ value: string; label: string; hint?: string }>,
  services: [] as Array<{ value: string; label: string; hint?: string }>,
  models: [] as Array<{ value: string; label: string; hint?: string }>,
  blogs: [] as Array<{ value: string; label: string; hint?: string }>,
};

const SYMPTOM_OPTIONS = DEFAULT_SYMPTOM_CATALOG.map((s) => ({
  value: s.key.replace(/_/g, '-'),
  label: s.label,
  hint: s.key,
}));

export function BlogAssociationsFields({
  token,
  editId,
  form,
  onChange,
}: {
  token: string;
  editId: string | null;
  form: BlogFormValues;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
}) {
  const [opened, setOpened] = useState(false);

  const { data: refs } = useAsyncResource(
    async (signal) => {
      const [brandsRes, servicesRes, modelsRes, blogsRes] = await Promise.all([
        adminListBrands(token, { page: 1, limit: 100 }, signal),
        adminGetServices(token, { page: 1, limit: 100 }, signal),
        adminListModels(token, { page: 1, limit: 100 }, signal),
        adminGetBlogs(token, { page: 1, limit: 60 }, signal),
      ]);
      return {
        brands: (brandsRes.data.items || []).map((b) => ({ value: b.slug, label: b.name, hint: b.publicStatus })),
        services: ((servicesRes.data.items || []) as Service[]).map((s) => ({ value: s.slug, label: s.title, hint: s.status })),
        models: (modelsRes.data.items || []).map((m) => ({
          value: m._id,
          label: `${m.modelName}${m.modelIdentifiers.length ? ` (${m.modelIdentifiers[0]})` : ''}`,
          hint: m.status,
        })),
        blogs: ((blogsRes.data.items || []) as Blog[])
          .filter((b) => b._id !== editId)
          .map((b) => ({ value: b.slug, label: b.title, hint: b.status || 'DRAFT' })),
      };
    },
    EMPTY_REFS,
    [token, editId, opened],
    Boolean(token && opened),
  );

  const selectedBrands = parseCsvTokens(form.relatedBrandSlugsText, 25);
  const selectedServices = parseCsvTokens(form.relatedServiceSlugsText, 8);
  const selectedGuides = parseCsvTokens(form.relatedBlogSlugsText, 8);
  const currentTags = parseCsvTokens(form.tagsText, 15);
  const symptomSet = new Set(SYMPTOM_OPTIONS.map((o) => o.value));
  const selectedSymptoms = currentTags.filter((t) => symptomSet.has(t));

  const syncSymptoms = (nextSymptoms: string[]) => {
    const nonSymptomTags = currentTags.filter((t) => !symptomSet.has(t));
    onChange((f) => ({ ...f, tagsText: [...nonSymptomTags, ...nextSymptoms].slice(0, 15).join(', ') }));
  };

  return (
    <details onToggle={(e) => setOpened((e.currentTarget as HTMLDetailsElement).open)} className="border-t border-[var(--brand-border)] pt-2">
      <summary className="text-xs font-semibold text-[var(--brand-primary)] cursor-pointer select-none py-1">
        Search &amp; Link Brands, Services, Verified Models, Symptoms &amp; Related Guides
      </summary>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <AssociationPickerField label="Related Brands" placeholder="Filter brands..." options={refs.brands} selected={selectedBrands} onChange={(next) => onChange((f) => ({ ...f, relatedBrandSlugsText: next.join(', ') }))} />
        <AssociationPickerField label="Related Services" placeholder="Filter services..." options={refs.services} selected={selectedServices} onChange={(next) => onChange((f) => ({ ...f, relatedServiceSlugsText: next.slice(0, 8).join(', ') }))} />
        <AssociationPickerField
          label="Verified Device Models"
          placeholder="Search model or A-number..."
          options={refs.models}
          selected={form.relatedModelIds}
          onChange={(next) => onChange((f) => ({ ...f, relatedModelIds: next.slice(0, 25) }))}
        />
        <AssociationPickerField
          label="Related Guides (Priority Links)"
          placeholder="Filter guides..."
          options={refs.blogs}
          selected={selectedGuides}
          onChange={(next) => onChange((f) => ({ ...f, relatedBlogSlugsText: next.slice(0, 8).join(', ') }))}
        />
        <div className="sm:col-span-2">
          <AssociationPickerField label="Symptom Tags (SSOT)" placeholder="Filter symptoms..." options={SYMPTOM_OPTIONS} selected={selectedSymptoms} onChange={syncSymptoms} />
        </div>
      </div>
    </details>
  );
}
