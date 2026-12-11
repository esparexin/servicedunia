'use client';

import { useState } from 'react';
import {
  adminCreateBlog,
  adminDeleteBlog,
  adminGetBlogPreview,
  adminGetBlogs,
  adminUpdateBlog,
  adminUpdateBlogStatus,
  EMPTY_PAGINATION,
  resolveAssetUrl,
  type Blog,
  type ContentStatus,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { ConfirmDialog, ModalDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BlogFormPanel, EMPTY_BLOG_FORM, type BlogFormValues } from './BlogFormPanel';

export function BlogManagerPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<BlogFormValues>(EMPTY_BLOG_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Blog | null>(null);
  const [previewPost, setPreviewPost] = useState<Blog | null>(null);
  const { busy, notice, setNotice, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetBlogs(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status }).then((res) => res.data),
    { items: [] as Blog[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status],
    Boolean(token),
  );
  const blogs = data.items;

  const resetForm = () => { setForm(EMPTY_BLOG_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const { tagsText, status, navVisible, ...rest } = form;
    const tags = Array.from(new Set(tagsText.split(',').map((t) => t.trim()).filter(Boolean))).slice(0, 15);
    const payload = { ...rest, tags, ...(isSuperAdmin ? { status, navVisible } : {}) };
    const saved = await runMutation(() => (editId ? adminUpdateBlog(token, editId, payload) : adminCreateBlog(token, payload)), `Content ${editId ? 'updated' : 'saved as Draft'}.`);
    if (saved) { resetForm(); reload(); }
  };

  const openPreview = async (id: string) => {
    if (!token) return;
    const res = await runMutation(() => adminGetBlogPreview(token, id));
    if (res?.data) setPreviewPost(res.data);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Content &amp; Knowledge Base</h1>
          <p className="text-slate-600 text-sm">Draft by default. Only Super Admin may publish, archive, or modify live articles.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ New Draft Entry'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && <SearchFilterBar query={pq.query} onQueryChange={pq.setQuery} placeholder="Search content..." searchLabel="Search CMS content" />}
      {showForm && token && (
        <BlogFormPanel token={token} isSuperAdmin={isSuperAdmin} editId={editId} form={form} onChange={setForm} onSubmit={handleSubmit} onCancel={resetForm} saving={busy} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })} />
      )}

      {loading ? <StateBanner tone="loading" message="Loading content..." /> : blogs.length === 0 ? <StateBanner tone="empty" message="No content found." /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {blogs.map((b) => {
            const effectiveStatus: ContentStatus = b.status || (b.isPublished ? 'PUBLISHED' : 'DRAFT');
            const canEdit = isSuperAdmin || effectiveStatus === 'DRAFT';
            return (
              <SectionCard key={b._id} className="flex flex-col sm:flex-row gap-4">
                {b.image && <img src={resolveAssetUrl(b.image)} alt={b.title} className="w-full sm:w-28 h-28 object-cover rounded-xl flex-shrink-0" />}
                <div className="flex-1 min-w-0 flex flex-col">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h2 className="font-extrabold text-blue-900 text-base line-clamp-1">{b.title}</h2>
                    <StatusBadge tone={effectiveStatus === 'PUBLISHED' ? 'success' : effectiveStatus === 'ARCHIVED' ? 'warning' : 'neutral'}>{effectiveStatus}</StatusBadge>
                  </div>
                  <p className="text-[11px] font-bold uppercase text-slate-500 mb-1">{(b.contentType || 'blog').replace('_', ' ')}</p>
                  <p className="text-slate-600 text-sm line-clamp-2 mb-3">{b.excerpt || b.content.replace(/<[^>]+>/g, '').slice(0, 100)}</p>
                  <div className="flex flex-wrap gap-2 mt-auto">
                    <Button variant="ghost" size="sm" onClick={() => openPreview(b._id)}>Preview</Button>
                    <Button variant="secondary" size="sm" disabled={!canEdit} onClick={() => { setEditId(b._id); setForm({ title: b.title, content: b.content, excerpt: b.excerpt || '', seoTitle: b.seoTitle || '', seoDescription: b.seoDescription || '', author: b.author || 'ServiceDunia Team', image: b.image || '', contentType: b.contentType || 'blog', navVisible: b.navVisible !== false, status: effectiveStatus, tagsText: (b.tags || []).join(', '), faqItems: b.faqItems || [] }); setShowForm(true); }}>Edit</Button>
                    {isSuperAdmin && (
                      <Button variant="ghost" size="sm" onClick={() => runMutation(() => adminUpdateBlogStatus(token || '', b._id, effectiveStatus === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED'), 'Status updated.').then((ok) => ok && reload())}>
                        {effectiveStatus === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                      </Button>
                    )}
                    <Button variant="danger" size="sm" disabled={!canEdit} onClick={() => setPendingDelete(b)}>Delete</Button>
                  </div>
                </div>
              </SectionCard>
            );
          })}
        </div>
      )}
      {!loading && <PaginationBar {...data.pagination} onPageChange={pq.setPage} onLimitChange={pq.setLimit} itemLabel="entries" />}

      <ModalDialog open={Boolean(previewPost)} onClose={() => setPreviewPost(null)} title={previewPost?.title || 'Preview'} maxWidthClass="max-w-2xl">
        {previewPost && (
          <div className="space-y-3 text-sm text-slate-700">
            <StatusBadge tone="info">{previewPost.status || (previewPost.isPublished ? 'PUBLISHED' : 'DRAFT')}</StatusBadge>
            {previewPost.excerpt && <p className="font-semibold italic text-slate-600">{previewPost.excerpt}</p>}
            <div className="whitespace-pre-wrap leading-relaxed border-t border-slate-100 pt-3">{previewPost.content}</div>
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Content" message={`Delete "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={busy} onConfirm={() => { if (!pendingDelete || !token) return; runMutation(() => adminDeleteBlog(token, pendingDelete._id), 'Content deleted.').then((ok) => { if (ok) { setPendingDelete(null); reload(); } }); }} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
