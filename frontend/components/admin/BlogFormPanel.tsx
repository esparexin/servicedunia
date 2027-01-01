'use client';

import { resolveAssetUrl, type Blog, type ContentStatus, type ContentType } from '@/lib/api';
import type { FaqItemDto, GalleryImageDto } from '@servicedunia/contracts';
import { resolveGalleryImages } from '@/lib/media';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { FaqItemsEditor } from '@/components/ui/FaqItemsEditor';
import { FormInput, FormTextarea } from '@/components/ui/FormField';
import { BlogFormSidebar } from './BlogFormSidebar';

export interface BlogFormValues {
  title: string;
  content: string;
  excerpt: string;
  quickAnswer: string;
  seoTitle: string;
  seoDescription: string;
  author: string;
  image: string;
  imageAlt: string;
  images: GalleryImageDto[];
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
  quickAnswer: '',
  seoTitle: '',
  seoDescription: '',
  author: 'ServiceDunia Team',
  image: '',
  imageAlt: '',
  images: [],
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
    quickAnswer: b.quickAnswer || '',
    seoTitle: b.seoTitle || '',
    seoDescription: b.seoDescription || '',
    author: b.author || 'ServiceDunia Team',
    image: b.image || '',
    imageAlt: b.imageAlt || '',
    images: resolveGalleryImages({
      images: b.images,
      legacyUrl: b.image,
      legacyAlt: b.imageAlt,
      fallbackAlt: `${b.title} — ServiceDunia Macherla`,
      resolveUrl: resolveAssetUrl,
    }),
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
  form: BlogFormValues;
  fieldErrors?: Record<string, string>;
  onClearError?: (field: string) => void;
  onChange: (updater: (prev: BlogFormValues) => BlogFormValues) => void;
  onSubmit: (event: React.FormEvent) => void;
  onCancel: () => void;
  saving: boolean;
  onUploadError: (message: string) => void;
}) {
  return (
    <SectionCard>
      <form onSubmit={onSubmit} className="space-y-5">
        <h2 className="text-lg font-bold text-[var(--brand-primary)] border-b border-[var(--brand-border-subtle)] pb-2">
          {editId ? 'Edit Content' : 'Create Content'}
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <FormInput label="Title" required placeholder="Five warning signs your laptop needs repair" error={fieldErrors.title} value={form.title} onChange={(e) => { onClearError?.('title'); onChange((f) => ({ ...f, title: e.target.value })); }} />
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
