'use client';

import type { Blog, ContentStatus, ContentType } from '@/lib/api';
import type { FaqItemDto } from '@servicedunia/contracts';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FaqItemsEditor } from '@/components/ui/FaqItemsEditor';
import { FormInput, FormSelect, FormTextarea } from '@/components/ui/FormField';
import { ImageUploadField } from '@/components/ui/ImageUploadField';

export interface BlogFormValues {
  title: string;
  content: string;
  excerpt: string;
  seoTitle: string;
  seoDescription: string;
  author: string;
  image: string;
  contentType: ContentType;
  navVisible: boolean;
  status: ContentStatus;
  tagsText: string;
  faqItems: FaqItemDto[];
}

export const EMPTY_BLOG_FORM: BlogFormValues = {
  title: '',
  content: '',
  excerpt: '',
  seoTitle: '',
  seoDescription: '',
  author: 'ServiceDunia Team',
  image: '',
  contentType: 'blog',
  navVisible: true,
  status: 'DRAFT',
  tagsText: '',
  faqItems: [],
};

export function toBlogFormValues(b: Blog, status: ContentStatus): BlogFormValues {
  return {
    title: b.title,
    content: b.content,
    excerpt: b.excerpt || '',
    seoTitle: b.seoTitle || '',
    seoDescription: b.seoDescription || '',
    author: b.author || 'ServiceDunia Team',
    image: b.image || '',
    contentType: b.contentType || 'blog',
    navVisible: b.navVisible !== false,
    status,
    tagsText: (b.tags || []).join(', '),
    faqItems: b.faqItems || [],
  };
}

export function BlogFormPanel({
  token,
  isSuperAdmin = false,
  editId,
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
  form: BlogFormValues;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
  onUploadError: (message: string) => void;
}) {
  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="space-y-5">
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          {editId ? 'Edit Content' : 'Create Content'}
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <FormInput label="Title" required placeholder="Five warning signs your laptop needs repair" value={form.title} onChange={(e) => onChange((f) => ({ ...f, title: e.target.value }))} />
            <FormTextarea label="Excerpt" rows={2} placeholder="Brief summary shown on cards..." value={form.excerpt} onChange={(e) => onChange((f) => ({ ...f, excerpt: e.target.value }))} />
            <FormTextarea label="Full Content" required rows={10} placeholder="Write article, guide, or troubleshooting steps..." value={form.content} onChange={(e) => onChange((f) => ({ ...f, content: e.target.value }))} />
            <FaqItemsEditor items={form.faqItems} onChange={(faqItems) => onChange((f) => ({ ...f, faqItems }))} />
          </div>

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
              <FormInput label="SEO Tags (comma-separated)" placeholder="laptop repair, ssd, macbook" value={form.tagsText} onChange={(e) => onChange((f) => ({ ...f, tagsText: e.target.value }))} />
            </div>

            <ImageUploadField label="Feature Image" token={token} value={form.image} alt="Feature preview" onChange={(url) => onChange((f) => ({ ...f, image: url }))} onError={onUploadError} />

            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3">
              <p className="text-xs font-bold text-blue-900 uppercase tracking-wider">SEO Configuration</p>
              <FormInput label="SEO Title" maxLength={70} value={form.seoTitle} onChange={(e) => onChange((f) => ({ ...f, seoTitle: e.target.value }))} />
              <FormTextarea label="SEO Description" rows={3} maxLength={160} value={form.seoDescription} onChange={(e) => onChange((f) => ({ ...f, seoDescription: e.target.value }))} />
            </div>
          </div>
        </div>

        <div className="flex gap-3 pt-4 border-t border-slate-100">
          <Button type="submit" loading={saving}>{editId ? 'Update Content' : 'Save Content'}</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        </div>
      </form>
    </SectionCard>
  );
}
