'use client';

import { MEDIA_TARGETS } from '@servicedunia/contracts';
import type { ContentStatus, ContentType } from '@/lib/api';
import type { BlogFormValues } from './BlogFormPanel';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { GalleryManagerField } from '@/components/ui/GalleryManagerField';

export function BlogFormSidebar({
  token,
  isSuperAdmin,
  form,
  onChange,
  onUploadError,
}: {
  token: string;
  isSuperAdmin: boolean;
  form: BlogFormValues;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
  onUploadError: (message: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="bg-[var(--brand-surface-subtle)] p-4 rounded-xl border border-[var(--brand-border)] space-y-3">
        <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">Classification &amp; Status</p>
        <FormSelect label="Content Type" value={form.contentType} onChange={(e) => onChange((f) => ({ ...f, contentType: e.target.value as ContentType }))}>
          <option value="blog">Blog Article</option>
          <option value="knowledge_base">Knowledge Base</option>
          <option value="troubleshooting">Troubleshooting Guide</option>
        </FormSelect>
        {isSuperAdmin ? (
          <>
            <FormSelect
              label="Publication Status"
              value={form.status}
              onChange={(e) => onChange((f) => ({ ...f, status: e.target.value as ContentStatus }))}
            >
              <option value="DRAFT">DRAFT - Private, Not Indexable</option>
              <option value="PUBLISHED">PUBLISHED - Live &amp; Indexable</option>
              <option value="ARCHIVED">ARCHIVED - Retired, Hidden from public</option>
            </FormSelect>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.navVisible} onChange={(e) => onChange((f) => ({ ...f, navVisible: e.target.checked }))} />
              <span>Show in archive navigation</span>
            </label>
          </>
        ) : (
          <p className="text-xs font-semibold text-slate-600">
            Status: <strong>{form.status}</strong> — Only Super Admin may publish or archive articles.
          </p>
        )}
        <FormInput label="Author Name" required value={form.author} onChange={(e) => onChange((f) => ({ ...f, author: e.target.value }))} />
        <FormInput label="SEO Tags (comma-separated)" placeholder="laptop-repair, no-power, macherla" value={form.tagsText} onChange={(e) => onChange((f) => ({ ...f, tagsText: e.target.value }))} />
      </div>

      <GalleryManagerField
        label="Article Gallery Images"
        token={token}
        target={MEDIA_TARGETS.BLOGS}
        filenameHint={form.title}
        defaultAlt={form.imageAlt || (form.title ? `${form.title} — ServiceDunia Macherla` : '')}
        images={form.images}
        onChange={(images) =>
          onChange((f) => ({
            ...f,
            images,
            image: images[0]?.secure_url || '',
            imageAlt: images[0]?.alt || '',
          }))
        }
        onError={onUploadError}
      />

      <div className="bg-[var(--brand-primary-light)]/60 p-4 rounded-xl border border-[var(--brand-info-border)] space-y-3">
        <p className="text-xs font-bold text-[var(--brand-primary)] uppercase tracking-wider">SEO Configuration</p>
        <FormInput label="SEO Title" maxLength={70} value={form.seoTitle} onChange={(e) => onChange((f) => ({ ...f, seoTitle: e.target.value }))} />
        <FormTextarea label="SEO Description" rows={3} maxLength={160} value={form.seoDescription} onChange={(e) => onChange((f) => ({ ...f, seoDescription: e.target.value }))} />
      </div>
    </div>
  );
}
