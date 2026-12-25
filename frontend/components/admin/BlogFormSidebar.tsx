'use client';

import type { ContentStatus, ContentType } from '@/lib/api';
import type { BlogFormValues } from './BlogFormPanel';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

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
      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
        <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">Classification &amp; Status</p>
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

      <ImageUploadField label="Feature Image" token={token} value={form.image} alt={form.imageAlt || 'Feature preview'} onChange={(url) => onChange((f) => ({ ...f, image: url }))} onError={onUploadError} />
      <FormInput
        label="Image Alt Text (accessible description)"
        maxLength={180}
        placeholder="e.g. Broken brass hinge mounts on a laptop lid inspected on bench"
        value={form.imageAlt}
        onChange={(e) => onChange((f) => ({ ...f, imageAlt: e.target.value }))}
      />

      <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
        <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">SEO Configuration</p>
        <FormInput label="SEO Title" maxLength={70} value={form.seoTitle} onChange={(e) => onChange((f) => ({ ...f, seoTitle: e.target.value }))} />
        <FormTextarea label="SEO Description" rows={3} maxLength={160} value={form.seoDescription} onChange={(e) => onChange((f) => ({ ...f, seoDescription: e.target.value }))} />
      </div>
    </div>
  );
}
