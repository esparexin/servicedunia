'use client';

import type { FaqItemDto } from '@servicedunia/contracts';
import type { Category, ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FaqItemsEditor } from '@/components/ui/FaqItemsEditor';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

export interface ServiceFormValues {
  title: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: string;
  seoTitle: string;
  seoDescription: string;
  city: string;
  state: string;
  isPopular: boolean;
  status: ContentStatus;
  imageUrl: string;
  imagePublicId: string;
  faqItems: FaqItemDto[];
}

export const EMPTY_SERVICE_FORM: ServiceFormValues = {
  title: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  price: '',
  seoTitle: '',
  seoDescription: '',
  city: 'Macherla',
  state: 'Andhra Pradesh',
  isPopular: false,
  status: 'DRAFT',
  imageUrl: '',
  imagePublicId: '',
  faqItems: [],
};

export function buildServicePayload(form: ServiceFormValues, isSuperAdmin: boolean) {
  return {
    title: form.title,
    categoryId: form.categoryId,
    shortDescription: form.shortDescription,
    description: form.description,
    price: form.price,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
    isPopular: form.isPopular,
    ...(isSuperAdmin ? { status: form.status } : {}),
    location: { city: form.city, state: form.state },
    faqItems: form.faqItems,
    ...(form.imageUrl && form.imagePublicId ? { image: { public_id: form.imagePublicId, secure_url: form.imageUrl } } : {}),
  };
}

export function ServiceFormPanel({
  token,
  isSuperAdmin = false,
  editId,
  categories,
  form,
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
  form: ServiceFormValues;
  onChange: (updater: (prev: ServiceFormValues) => ServiceFormValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
  onUploadError: (message: string) => void;
}) {
  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <h2 className="col-span-full text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          {editId ? 'Edit Service' : 'Create New Service'}
        </h2>

        <div className="space-y-4">
          <FormInput label="Service Title" required placeholder="e.g. Keyboard Replacement" value={form.title} onChange={(e) => onChange((f) => ({ ...f, title: e.target.value }))} />
          <FormSelect label="Category" required value={form.categoryId} onChange={(e) => onChange((f) => ({ ...f, categoryId: e.target.value }))}>
            <option value="">Select category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </FormSelect>
          <FormInput label="Price (Optional)" placeholder="e.g. ₹500 – ₹2,000" value={form.price} onChange={(e) => onChange((f) => ({ ...f, price: e.target.value }))} />
          <div className="grid grid-cols-2 gap-3">
            <FormInput label="City" value={form.city} onChange={(e) => onChange((f) => ({ ...f, city: e.target.value }))} />
            <FormInput label="State" value={form.state} onChange={(e) => onChange((f) => ({ ...f, state: e.target.value }))} />
          </div>
          <label className="flex items-center gap-3 bg-orange-50 p-3 rounded-xl border border-orange-100 cursor-pointer text-sm font-bold text-orange-900">
            <input type="checkbox" checked={form.isPopular} onChange={(e) => onChange((f) => ({ ...f, isPopular: e.target.checked }))} className="w-4 h-4 rounded border-slate-300" />
            <span>Mark as Popular Service</span>
          </label>
          {isSuperAdmin ? (
            <FormSelect label="Publication Status" value={form.status} onChange={(e) => onChange((f) => ({ ...f, status: e.target.value as ContentStatus }))}>
              <option value="DRAFT">DRAFT - Hidden from public</option>
              <option value="PUBLISHED">PUBLISHED - Live &amp; Searchable</option>
              <option value="ARCHIVED">ARCHIVED - Searchable Archive &amp; Direct URL</option>
            </FormSelect>
          ) : (
            <p className="text-xs font-semibold text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-200">
              Status: <strong>{form.status}</strong> — Only Super Admin may publish or archive services.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <ImageUploadField
            label="Service Image"
            token={token}
            value={form.imageUrl}
            alt="Service image preview"
            onChange={(url, publicId) => onChange((f) => ({ ...f, imageUrl: url, imagePublicId: publicId || '' }))}
            onError={onUploadError}
          />
          <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
            <p className="text-sm font-bold text-blue-900">SEO Configuration</p>
            <FormInput label="SEO Title (max 70 chars)" maxLength={70} value={form.seoTitle} onChange={(e) => onChange((f) => ({ ...f, seoTitle: e.target.value }))} />
            <FormTextarea label="SEO Description (max 160 chars)" rows={3} maxLength={160} value={form.seoDescription} onChange={(e) => onChange((f) => ({ ...f, seoDescription: e.target.value }))} />
          </div>
        </div>

        <div className="col-span-full space-y-4">
          <FormTextarea label="Short Description" rows={2} placeholder="Brief snippet shown on cards..." value={form.shortDescription} onChange={(e) => onChange((f) => ({ ...f, shortDescription: e.target.value }))} />
          <FormTextarea label="Detailed Description" rows={4} placeholder="Detailed repair workflow and included checks..." value={form.description} onChange={(e) => onChange((f) => ({ ...f, description: e.target.value }))} />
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
