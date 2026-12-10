'use client';

import type { Category } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';

export interface ServiceFormValues {
  title: string;
  categoryId: string;
  shortDescription: string;
  description: string;
  price: string;
  seoTitle: string;
  seoDescription: string;
  isPopular: boolean;
}

export const EMPTY_SERVICE_FORM: ServiceFormValues = {
  title: '',
  categoryId: '',
  shortDescription: '',
  description: '',
  price: '',
  seoTitle: '',
  seoDescription: '',
  isPopular: false,
};

export function ServiceFormPanel({
  editId,
  categories,
  form,
  onChange,
  onSubmit,
  onCancel,
  saving,
}: {
  editId: string | null;
  categories: Category[];
  form: ServiceFormValues;
  onChange: (updater: (prev: ServiceFormValues) => ServiceFormValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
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
            {categories.map((c) => (
              <option key={c._id} value={c._id}>{c.name}</option>
            ))}
          </FormSelect>
          <FormInput label="Price (Optional)" placeholder="e.g. ₹500 – ₹2,000" value={form.price} onChange={(e) => onChange((f) => ({ ...f, price: e.target.value }))} />
          <label className="flex items-center gap-3 bg-orange-50 p-3 rounded-xl border border-orange-100 cursor-pointer text-sm font-bold text-orange-900">
            <input type="checkbox" checked={form.isPopular} onChange={(e) => onChange((f) => ({ ...f, isPopular: e.target.checked }))} className="w-4 h-4 rounded border-slate-300" />
            <span>Mark as Popular Service</span>
          </label>
        </div>

        <div className="space-y-4 bg-blue-50/50 p-4 rounded-xl border border-blue-100">
          <p className="text-sm font-bold text-blue-900">SEO Configuration</p>
          <FormInput label="SEO Title (max 70 chars)" maxLength={70} value={form.seoTitle} onChange={(e) => onChange((f) => ({ ...f, seoTitle: e.target.value }))} />
          <FormTextarea label="SEO Description (max 160 chars)" rows={3} maxLength={160} value={form.seoDescription} onChange={(e) => onChange((f) => ({ ...f, seoDescription: e.target.value }))} />
        </div>

        <div className="col-span-full space-y-4">
          <FormTextarea label="Short Description" rows={2} placeholder="Brief snippet shown on cards..." value={form.shortDescription} onChange={(e) => onChange((f) => ({ ...f, shortDescription: e.target.value }))} />
          <FormTextarea label="Detailed Description" rows={4} placeholder="Detailed repair workflow and included checks..." value={form.description} onChange={(e) => onChange((f) => ({ ...f, description: e.target.value }))} />
        </div>

        <div className="col-span-full flex gap-3 pt-4 border-t border-slate-100">
          <Button type="submit" loading={saving}>{editId ? 'Update Service' : 'Add Service'}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </SectionCard>
  );
}
