'use client';

import { MEDIA_TARGETS, type CommonProblemPresetDto, type DeviceBrandDto } from '@servicedunia/contracts';
import type { Category, ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FaqItemsEditor } from '@/components/ui/FaqItemsEditor';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';
import { ServiceCompatibilityFields } from './ServiceCompatibilityFields';
import type { ServiceFormValues } from './serviceFormHelpers';

export function ServiceFormPanel({
  token,
  isSuperAdmin = false,
  editId,
  categories,
  brands = [],
  symptomPresets = [],
  form,
  fieldErrors = {},
  onClearError,
  onChange,
  onSubmit,
  onCancel,
  saving,
  onUploadError,
}: {
  token: string;
  isSuperAdmin?: boolean;
  editId: string | null;
  categories: Category[];
  brands?: DeviceBrandDto[];
  symptomPresets?: CommonProblemPresetDto[];
  form: ServiceFormValues;
  fieldErrors?: Record<string, string>;
  onClearError?: (field: string) => void;
  onChange: (updater: (prev: ServiceFormValues) => ServiceFormValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
  onUploadError: (message: string) => void;
}) {
  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <h2 className="col-span-full text-lg font-bold text-[var(--brand-primary)] border-b border-[var(--brand-border-subtle)] pb-2">
          {editId ? 'Edit Service' : 'Create New Service'}
        </h2>

        <div className="space-y-4">
          <FormInput label="Service Title" required placeholder="e.g. Keyboard Replacement" error={fieldErrors.title} value={form.title} onChange={(e) => { onClearError?.('title'); onChange((f) => ({ ...f, title: e.target.value })); }} />
          <FormSelect label="Category" required error={fieldErrors.category || fieldErrors.categoryId} value={form.categoryId} onChange={(e) => { onClearError?.('category'); onChange((f) => ({ ...f, categoryId: e.target.value })); }}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </FormSelect>
          <FormInput label="Price (Optional)" placeholder="e.g. ₹500 – ₹2,000" value={form.price} onChange={(e) => onChange((f) => ({ ...f, price: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="City Override (optional)" placeholder="Business Settings default" value={form.city} onChange={(e) => onChange((f) => ({ ...f, city: e.target.value }))} />
            <FormInput label="State Override (optional)" placeholder="Business Settings default" value={form.state} onChange={(e) => onChange((f) => ({ ...f, state: e.target.value }))} />
          </div>
          <label className="flex items-center gap-3 bg-[var(--brand-success-bg)] p-3 rounded-lg border border-[var(--brand-success-border)] cursor-pointer text-sm font-semibold text-[var(--brand-success)]">
            <input type="checkbox" checked={form.isPopular} onChange={(e) => onChange((f) => ({ ...f, isPopular: e.target.checked }))} className="w-4 h-4 rounded border-slate-300" />
            <span>Mark as Popular Service</span>
          </label>
          {isSuperAdmin ? (
            <div className="space-y-2">
              <FormSelect label="Publication Status" value={form.status} onChange={(e) => onChange((f) => ({ ...f, status: e.target.value as ContentStatus }))}>
                <option value="DRAFT">DRAFT - Hidden from public</option>
                <option value="PUBLISHED">PUBLISHED - Live &amp; Indexable</option>
                <option value="ARCHIVED">ARCHIVED - Retired, Hidden from public</option>
              </FormSelect>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={form.navVisible} onChange={(e) => onChange((f) => ({ ...f, navVisible: e.target.checked }))} />
                <span>Show in navigation &amp; featured listings</span>
              </label>
            </div>
          ) : (
            <p className="text-xs font-semibold text-[var(--brand-muted)] bg-[var(--brand-surface-subtle)] p-3 rounded-xl border border-[var(--brand-border)]">
              Status: <strong>{form.status}</strong> — Only Super Admin may publish or archive services.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <GalleryManagerField
            label="Service Gallery Images"
            token={token}
            target={MEDIA_TARGETS.SERVICES}
            filenameHint={form.title}
            defaultAlt={form.title ? `${form.title} at ServiceDunia Macherla` : ''}
            images={form.images}
            onChange={(images) => onChange((f) => ({ ...f, images }))}
            onError={onUploadError}
          />
          <div className="bg-[var(--brand-primary-light)]/60 p-4 rounded-xl border border-[var(--brand-info-border)] space-y-3">
            <p className="text-sm font-bold text-[var(--brand-primary)]">SEO Configuration</p>
            <FormInput label="SEO Title (max 70 chars)" maxLength={70} error={fieldErrors.seoTitle} value={form.seoTitle} onChange={(e) => { onClearError?.('seoTitle'); onChange((f) => ({ ...f, seoTitle: e.target.value })); }} />
            <FormTextarea
              label="SEO Description (max 160 chars)" rows={3} maxLength={160} error={fieldErrors.seoDescription}
              value={form.seoDescription} onChange={(e) => { onClearError?.('seoDescription'); onChange((f) => ({ ...f, seoDescription: e.target.value })); }}
            />
          </div>
        </div>

        <div className="col-span-full space-y-4">
          <FormTextarea label="Short Description" rows={2} placeholder="Brief snippet shown on cards..." value={form.shortDescription} onChange={(e) => onChange((f) => ({ ...f, shortDescription: e.target.value }))} />
          <FormTextarea label="Detailed Description" rows={4} placeholder="Detailed repair workflow and included checks..." value={form.description} onChange={(e) => onChange((f) => ({ ...f, description: e.target.value }))} />
          <ServiceCompatibilityFields
            brands={brands}
            symptomPresets={symptomPresets}
            deviceTypes={form.deviceTypes}
            supportedBrands={form.supportedBrands}
            supportedModelFamilies={form.supportedModelFamilies}
            symptomKeys={form.symptomKeys}
            isSpecialist={form.isSpecialist}
            onChangeDeviceTypes={(deviceTypes) => onChange((f) => ({ ...f, deviceTypes }))}
            onChangeSupportedBrands={(supportedBrands) => onChange((f) => ({ ...f, supportedBrands }))}
            onChangeModelFamilies={(supportedModelFamilies) => onChange((f) => ({ ...f, supportedModelFamilies }))}
            onChangeSymptomKeys={(symptomKeys) => onChange((f) => ({ ...f, symptomKeys }))}
            onChangeSpecialist={(isSpecialist) => onChange((f) => ({ ...f, isSpecialist }))}
          />
          <FaqItemsEditor items={form.faqItems} onChange={(faqItems) => onChange((f) => ({ ...f, faqItems }))} />
        </div>

        <div className="col-span-full flex gap-3 pt-4 border-t border-slate-100">
          <Button type="submit" loading={saving}>{editId ? 'Update Service' : 'Add Service'}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </SectionCard>
  );
}
