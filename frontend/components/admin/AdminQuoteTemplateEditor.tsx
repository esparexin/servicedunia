'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { PERMISSIONS, quoteSlugify, type MasterAttributeDto, type MasterUnitDto, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { fetchAllAdminQuoteCategories } from '@/lib/quote-admin-api';
import { fetchTemplateEditorContext, updateFormTemplate } from '@/lib/quote-master-api';
import {
  buildTemplateFieldsPayload,
  mapTemplateFieldsToDrafts,
} from '@/lib/quote-master-options';
import { useAbortableLoad } from '@/hooks/useAbortableLoad';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { FormInput } from '@/components/ui/FormField';
import { ArrowLeftIcon } from '@/components/ui/Icons';
import { MobileActionBar } from '@/components/ui/MobileActionBar';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SkeletonPanel } from '@/components/ui/SkeletonPanel';
import { StateBanner } from '@/components/ui/StateBanner';
import { AdminQuoteTemplateFieldsEditor, type TemplateFieldDraft } from './AdminQuoteTemplateFieldsEditor';

export function AdminQuoteTemplateEditor({ templateId }: { templateId: string }) {
  const router = useRouter();
  const { token, can } = useAdminAuth();
  const canManage = can(PERMISSIONS.QUOTE_MASTER_DATA_MANAGE);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [fields, setFields] = useState<TemplateFieldDraft[]>([]);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [addAttrId, setAddAttrId] = useState('');
  const [loadedId, setLoadedId] = useState('');
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(dirty);

  useAbortableLoad(
    token && canManage ? `${token}:${templateId}` : '',
    (signal) => Promise.all([fetchTemplateEditorContext(token!, templateId, signal), fetchAllAdminQuoteCategories(token!, undefined, signal)]),
    ([[tpl, attrs, unitList], catList]) => {
      setName(tpl.name); setSlug(tpl.slug); setDescription(tpl.description || ''); setIsActive(tpl.isActive);
      setCategoryIds(tpl.assignedCategoryIds || []);
      setFields(mapTemplateFieldsToDrafts(tpl.fields));
      setCategories(catList || []); setAttributes(attrs || []); setUnits(unitList || []);
      setDirty(false); setError(''); setLoadedId(templateId);
    },
    (err) => { setError(err instanceof Error ? err.message : 'Unable to load template.'); setLoadedId(templateId); },
  );

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !name.trim()) return;
    setBusy(true); setError(''); setSavedNotice('');
    try {
      await updateFormTemplate(token, templateId, {
        name: name.trim(), slug: slug.trim() || quoteSlugify(name), description: description.trim() || null, isActive, categoryIds,
        fields: buildTemplateFieldsPayload(fields, attributes),
      });
      setDirty(false); setSavedNotice('Template saved.');
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unable to save template.'); }
    finally { setBusy(false); }
  };

  if (!canManage) return <PermissionGate anyOf={[PERMISSIONS.QUOTE_MASTER_DATA_MANAGE]}>{null}</PermissionGate>;
  if (loadedId !== templateId) return <SkeletonPanel variant="detail" label="Loading template editor" />;

  return (
    <div className="max-w-4xl pb-24 md:pb-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => guardAction(() => router.push('/admin/quote-master-data'))}
          className="sd-compact inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-white px-3 text-xs font-semibold text-[var(--brand-text)] hover:border-[var(--brand-primary)]"
        >
          <ArrowLeftIcon /> Quote Master Data
        </button>
        <div className="hidden md:flex items-center gap-2">
          <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-master-data'))}>Cancel</Button>
          <Button type="submit" form="admin-quote-template-form" size="sm" variant="primary" loading={busy}>Save Changes</Button>
        </div>
      </div>

      <PageHeader title={`Edit Template: ${name}`} />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {savedNotice && <StateBanner tone="success" message={savedNotice} onDismiss={() => setSavedNotice('')} />}

      <form id="admin-quote-template-form" onSubmit={handleSubmit} className="space-y-4">
        <section className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormInput label="Template Name" required value={name} onChange={(e) => { setName(e.target.value); setDirty(true); }} />
            <FormInput label="Slug" required value={slug} onChange={(e) => { setSlug(e.target.value); setDirty(true); }} />
          </div>
          <FormInput label="Description" value={description} onChange={(e) => { setDescription(e.target.value); setDirty(true); }} />
          <label className="sd-compact inline-flex items-center gap-2 text-xs font-medium text-[var(--brand-text)]">
            <input type="checkbox" checked={isActive} onChange={(e) => { setIsActive(e.target.checked); setDirty(true); }} /> Active template
          </label>
          <div className="space-y-1.5 border-t border-[var(--brand-border-subtle)] pt-3">
            <span className="block text-xs font-semibold text-[var(--brand-text)]">Assigned Categories</span>
            <div className="flex flex-wrap gap-3 text-xs">
              {categories.map((cat) => (
                <label key={cat.id} className="sd-compact inline-flex items-center gap-1.5">
                  <input type="checkbox" checked={categoryIds.includes(cat.id)} onChange={() => { setCategoryIds((prev) => prev.includes(cat.id) ? prev.filter((id) => id !== cat.id) : [...prev, cat.id]); setDirty(true); }} />
                  <span>{cat.name}</span>
                </label>
              ))}
            </div>
          </div>
        </section>

        <AdminQuoteTemplateFieldsEditor
          fields={fields} attributes={attributes} units={units} addAttrId={addAttrId} onAddAttrIdChange={setAddAttrId}
          onAddField={() => {
            if (!addAttrId) return;
            setFields((prev) => [...prev, {
              attributeId: addAttrId, section: 'essential', isRequired: false, isVariantOption: false, labelOverride: '', sortOrder: prev.length,
              defaultValueText: '', unitIdOverride: null, optionsOverrideText: '', existingOptionsOverride: null, conditionalRuleOverride: null,
            }]);
            setAddAttrId(''); setDirty(true);
          }}
          onUpdateField={(idx, patch) => { setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f))); setDirty(true); }}
          onRemoveField={(idx) => { setFields((prev) => prev.filter((_, i) => i !== idx)); setDirty(true); }}
        />
      </form>

      <MobileActionBar ariaLabel="Save template">
        <Button type="button" size="sm" variant="ghost" onClick={() => guardAction(() => router.push('/admin/quote-master-data'))}>Cancel</Button>
        <Button type="submit" form="admin-quote-template-form" variant="primary" className="flex-1" loading={busy}>Save Template</Button>
      </MobileActionBar>
      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Changes?" message="Discard edits and return to Quote Master Data?" confirmLabel="Discard" danger onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
