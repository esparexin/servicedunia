'use client';

import type { FormEvent } from 'react';
import { MEDIA_TARGETS, type ContentStatus, type GalleryImageDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';

export interface CategoryFormState {
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
  images: GalleryImageDto[];
  status: ContentStatus;
  navVisible: boolean;
}

export function CategoryFormCard({
  token,
  editId,
  isSuperAdmin,
  form,
  fieldErrors = {},
  onClearError,
  busy,
  onChange,
  onUploadError,
  onSubmit,
  onCancel,
}: {
  token: string;
  editId: string | null;
  isSuperAdmin: boolean;
  form: CategoryFormState;
  fieldErrors?: Record<string, string>;
  onClearError?: (field: string) => void;
  busy: boolean;
  onChange: (updater: (prev: CategoryFormState) => CategoryFormState) => void;
  onUploadError: (message: string) => void;
  onSubmit: (event: FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <h2 className="col-span-full text-lg font-bold text-[var(--brand-primary)]">{editId ? 'Edit Category' : 'Create Draft Category'}</h2>
        <FormInput label="Category Name" required placeholder="e.g. Laptop Repair" error={fieldErrors.name} value={form.name} onChange={(e) => { onClearError?.('name'); onChange((f) => ({ ...f, name: e.target.value })); }} />
        <FormInput label="Display Order" type="number" min={0} max={10000} value={form.sortOrder} onChange={(e) => onChange((f) => ({ ...f, sortOrder: Number(e.target.value) || 0 }))} />
        <div className="col-span-full">
          <FormInput label="Description" placeholder="Brief description of this category" value={form.description} onChange={(e) => onChange((f) => ({ ...f, description: e.target.value }))} />
        </div>
        <div className="col-span-full">
          <GalleryManagerField
            label="Category Gallery Images"
            token={token}
            target={MEDIA_TARGETS.CATEGORIES}
            filenameHint={form.name}
            defaultAlt={form.name ? `${form.name} in Macherla` : ''}
            images={form.images}
            onChange={(images) => onChange((f) => ({ ...f, images }))}
            onError={onUploadError}
          />
        </div>
        {isSuperAdmin && (
          <div className="col-span-full grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
            <FormSelect label="Publication Status" value={form.status} onChange={(e) => onChange((f) => ({ ...f, status: e.target.value as ContentStatus }))}>
              <option value="DRAFT">DRAFT - Hidden from public</option>
              <option value="PUBLISHED">PUBLISHED - Live in listings &amp; sitemap</option>
              <option value="ARCHIVED">ARCHIVED - Retired, Hidden from public</option>
            </FormSelect>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pb-2.5 cursor-pointer">
              <input type="checkbox" checked={form.navVisible} onChange={(e) => onChange((f) => ({ ...f, navVisible: e.target.checked }))} />
              <span>Show in public navigation menus</span>
            </label>
          </div>
        )}
        <div className="col-span-full flex gap-3">
          <Button type="submit" loading={busy}>{editId ? 'Update Category' : 'Save Draft Category'}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </SectionCard>
  );
}
