'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { adminGetBlogs, type Blog } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FaqItemsEditor } from '@/components/ui/FaqItemsEditor';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { BlogFormSidebar } from './BlogFormSidebar';
import { BlogMetadataFields } from './BlogMetadataFields';
import type { BlogFormValues } from './blogFormHelpers';

export { buildBlogSubmitPayload, toBlogFormValues, type BlogFormValues } from './blogFormHelpers';

export const EMPTY_BLOG_FORM: BlogFormValues = {
  title: '',
  content: '',
  excerpt: '',
  quickAnswer: '',
  seoTitle: '',
  seoDescription: '',
  author: 'ServiceDunia Team',
  image: '',
  imageAlt: '',
  images: [],
  contentType: 'blog',
  osPlatforms: [],
  dataPreservationNotice: '',
  relatedBrandSlugsText: '',
  relatedServiceSlugsText: '',
  relatedModelIds: [],
  relatedBlogSlugsText: '',
  lastVerifiedAt: '',
  reviewedBy: '',
  verificationSourcesText: '',
  navVisible: true,
  status: 'DRAFT',
  tagsText: '',
  faqItems: [],
};

export function BlogFormPanel({
  token, isSuperAdmin = false, editId, form, fieldErrors = {},
  onClearError, onChange, onSubmit, onCancel, saving, onUploadError,
}: {
  token: string; isSuperAdmin?: boolean; editId: string | null; form: BlogFormValues;
  fieldErrors?: Record<string, string>; onClearError?: (field: string) => void;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
  onSubmit: (event: FormEvent) => void; onCancel: () => void; saving: boolean; onUploadError: (message: string) => void;
}) {
  const [similarState, setSimilarState] = useState<{ titleKey: string; items: Blog[] }>({ titleKey: '', items: [] });
  const titleQuery = form.title.trim().split(/\s+/).slice(0, 4).join(' ');

  useEffect(() => {
    if (!token || form.title.trim().length < 6) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await adminGetBlogs(token, { q: titleQuery, limit: 4 });
        if (!cancelled) {
          setSimilarState({
            titleKey: titleQuery,
            items: (res.data.items || []).filter((item) => item._id !== editId),
          });
        }
      } catch {
        // Ignore transient lookup failures while typing
      }
    }, 320);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [editId, form.title, titleQuery, token]);

  const similarPosts = form.title.trim().length >= 6 && similarState.titleKey === titleQuery ? similarState.items : [];

  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="space-y-5">
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">{editId ? 'Edit Content' : 'Create Content'}</h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <FormInput label="Title" required placeholder="Five warning signs your laptop needs repair" error={fieldErrors.title} value={form.title} onChange={(e) => { onClearError?.('title'); onChange((f) => ({ ...f, title: e.target.value })); }} />
            {similarPosts.length > 0 && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                Similar guides found ({similarPosts.map((p) => `"${p.title}" [${p.status || 'DRAFT'}]`).join(', ')}) — update or link an existing guide instead of creating duplicates.
              </p>
            )}
            <FormTextarea label="Excerpt" rows={2} placeholder="Brief summary shown on cards..." error={fieldErrors.excerpt} value={form.excerpt} onChange={(e) => { onClearError?.('excerpt'); onChange((f) => ({ ...f, excerpt: e.target.value })); }} />
            <FormTextarea
              label="Quick Answer (AEO Direct Summary)"
              rows={2}
              maxLength={400}
              placeholder="Concise 1-2 sentence direct answer for readers and search engines..."
              error={fieldErrors.quickAnswer}
              value={form.quickAnswer}
              onChange={(e) => { onClearError?.('quickAnswer'); onChange((f) => ({ ...f, quickAnswer: e.target.value })); }}
            />
            <FormTextarea
              label="Full Content (supports ## Headings and - Bullets)"
              required
              rows={10}
              placeholder="Write structured article, guide, or troubleshooting steps..."
              error={fieldErrors.content}
              value={form.content}
              onChange={(e) => { onClearError?.('content'); onChange((f) => ({ ...f, content: e.target.value })); }}
            />
            <BlogMetadataFields token={token} editId={editId} form={form} onChange={onChange} />
            <FaqItemsEditor items={form.faqItems} onChange={(faqItems) => onChange((f) => ({ ...f, faqItems }))} />
          </div>
          <BlogFormSidebar token={token} isSuperAdmin={isSuperAdmin} form={form} onChange={onChange} onUploadError={onUploadError} />
        </div>
        <div className="flex gap-3 pt-4 border-t border-slate-100">
          <Button type="submit" loading={saving}>{editId ? 'Update Content' : 'Save Content'}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </SectionCard>
  );
}
