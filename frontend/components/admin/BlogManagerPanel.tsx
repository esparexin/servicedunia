'use client';

import { useState } from 'react';
import {
  adminBulkUpdateBlogsStatus,
  adminCreateBlog,
  adminDeleteBlog,
  adminGetBlogPreview,
  adminGetBlogs,
  adminUpdateBlog,
  adminUpdateBlogStatus,
  EMPTY_PAGINATION,
  type Blog,
  type ContentStatus,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useBulkSelection } from '@/hooks/useBulkSelection';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, ModalDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { GuideContentRenderer } from '@/components/public/GuideContentRenderer';
import { BlogFormPanel, buildBlogSubmitPayload, EMPTY_BLOG_FORM, toBlogFormValues, type BlogFormValues } from './BlogFormPanel';
import { BlogItemCard } from './BlogItemCard';
import { formatBulkPublicationNotice } from './BulkPublicationBar';
import { PublicationToolbar } from './PublicationToolbar';

export function BlogManagerPanel() {
  const { token, admin } = useAdminAuth();
  const isSuperAdmin = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState<BlogFormValues>(EMPTY_BLOG_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Blog | null>(null);
  const [previewPost, setPreviewPost] = useState<Blog | null>(null);
  const { busy, notice, fieldErrors, setNotice, clearFieldError, clearNotice, runMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: { status: 'all' } });
  const sel = useBulkSelection();
  const isDirty = showForm && Boolean(form.title || form.content || form.excerpt);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const { data, loading, error, reload } = useAsyncResource(
    () => adminGetBlogs(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }).then((res) => res.data),
    { items: [] as Blog[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const blogs = data.items;

  const resetForm = () => { setForm(EMPTY_BLOG_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const payload = buildBlogSubmitPayload(form, isSuperAdmin);
    const saved = await runMutation(() => (editId ? adminUpdateBlog(token, editId, payload) : adminCreateBlog(token, payload)), `Content ${editId ? 'updated' : 'saved as Draft'}.`);
    if (saved) { resetForm(); reload(); }
  };

  const openPreview = async (id: string) => {
    if (!token) return;
    const res = await runMutation(() => adminGetBlogPreview(token, id));
    if (res?.data) setPreviewPost(res.data);
  };

  const handleBulk = async (status: ContentStatus) => {
    if (!token || sel.selectedIds.length === 0) return;
    const res = await runMutation(() => adminBulkUpdateBlogsStatus(token, sel.selectedIds, status));
    if (res?.data) { setNotice({ tone: res.data.failed.length > 0 ? 'error' : 'success', message: formatBulkPublicationNotice(res.data) }); sel.clearSelection(); reload(); }
  };
  const pageIds = blogs.map((b) => b._id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Content &amp; Knowledge Base</h1>
          <p className="text-slate-600 text-sm">Draft by default. Only Super Admin may publish, archive, or modify live articles.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? guardAction(resetForm) : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ New Draft Entry'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && token && (
        <PublicationToolbar
          token={token} entityType="BLOG" isSuperAdmin={isSuperAdmin} pq={pq} sel={sel} statusKey="status"
          searchPlaceholder="Search content..." searchLabel="Search CMS content" pageIds={pageIds} busy={busy} onBulkUpdate={handleBulk}
        />
      )}
      {showForm && token && (
        <BlogFormPanel
          token={token} isSuperAdmin={isSuperAdmin} editId={editId} form={form} fieldErrors={fieldErrors}
          onClearError={clearFieldError} onChange={setForm} onSubmit={handleSubmit} onCancel={() => guardAction(resetForm)}
          saving={busy} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })}
        />
      )}

      {loading ? <StateBanner tone="loading" message="Loading content..." /> : blogs.length === 0 ? <StateBanner tone="empty" message="No content found." /> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {blogs.map((b) => (
            <BlogItemCard
              key={b._id}
              blog={b}
              isSuperAdmin={isSuperAdmin}
              selected={sel.isSelected(b._id)}
              onToggleSelect={() => sel.toggleId(b._id)}
              onPreview={() => openPreview(b._id)}
              onToggleStatus={(next) => runMutation(() => adminUpdateBlogStatus(token || '', b._id, next), 'Status updated.').then((ok) => ok && reload())}
              onEdit={(status) => { setEditId(b._id); setForm(toBlogFormValues(b, status)); setShowForm(true); }}
              onDelete={() => setPendingDelete(b)}
            />
          ))}
        </div>
      )}
      {!loading && <PaginationBar {...data.pagination} onPageChange={(p) => { sel.clearSelection(); pq.setPage(p); }} onLimitChange={(l) => { sel.clearSelection(); pq.setLimit(l); }} itemLabel="entries" />}

      <ModalDialog open={Boolean(previewPost)} onClose={() => setPreviewPost(null)} title={previewPost?.title || 'Preview'} maxWidthClass="max-w-2xl">
        {previewPost && (
          <div className="space-y-3 text-sm text-slate-700">
            <StatusBadge tone="info">{previewPost.status || (previewPost.isPublished ? 'PUBLISHED' : 'DRAFT')}</StatusBadge>
            {previewPost.excerpt && <p className="font-semibold italic text-slate-600">{previewPost.excerpt}</p>}
            <div className="border-t border-slate-100 pt-3">
              <GuideContentRenderer quickAnswer={previewPost.quickAnswer} dataPreservationNotice={previewPost.dataPreservationNotice} verificationSources={previewPost.verificationSources} content={previewPost.content} />
            </div>
          </div>
        )}
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(pendingDelete)} title="Delete Content" message={`Delete "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={busy}
        onConfirm={() => { if (!pendingDelete || !token) return; runMutation(() => adminDeleteBlog(token, pendingDelete._id), 'Content deleted.').then((ok) => { if (ok) { setPendingDelete(null); reload(); } }); }}
        onCancel={() => setPendingDelete(null)}
      />
      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Article" message="Discard unsaved blog or guide changes?" confirmLabel="Discard" loading={false} onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
