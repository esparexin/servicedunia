'use client';

import { useState } from 'react';
import { PERMISSIONS } from '@servicedunia/contracts';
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
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { ConfirmDialog, ModalDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BlogFormPanel, EMPTY_BLOG_FORM } from './BlogFormPanel';
import { buildBlogSubmitPayload, toBlogFormValues, type BlogFormValues } from './blogFormHelpers';
import { BlogItemCard } from './BlogItemCard';
import { formatBulkPublicationNotice } from './BulkPublicationBar';
import { GuideContentRenderer } from '@/components/public/GuideContentRenderer';
import { PublicationToolbar } from './PublicationToolbar';

export function BlogManagerPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.CMS_BLOGS_READ);
  const canWrite = can(PERMISSIONS.CMS_BLOGS_WRITE);
  const canPublish = can(PERMISSIONS.CMS_BLOGS_PUBLISH);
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

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) => adminGetBlogs(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, status: pq.filters.status, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((res) => res.data),
    { items: [] as Blog[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.filters.status, pq.sortBy, pq.sortOrder],
    Boolean(token) && canRead,
  );
  const blogs = data.items;

  const resetForm = () => { setForm(EMPTY_BLOG_FORM); setEditId(null); setShowForm(false); };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !canWrite) return;
    const payload = buildBlogSubmitPayload(form, canPublish);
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
    <PermissionGate anyOf={[PERMISSIONS.CMS_BLOGS_READ]}>
    <div className="space-y-3.5">
      <PageHeader
        title="Content & Knowledge Base"
        action={canWrite ? <Button size="sm" variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? guardAction(resetForm) : setShowForm(true))}>{showForm ? 'Cancel' : '+ New Draft'}</Button> : undefined}
      />

      {error && <StateBanner tone="error" message={error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}
      {!showForm && token && (
        <PublicationToolbar
          token={token} entityType="BLOG" isSuperAdmin={canPublish} pq={pq} sel={sel} statusKey="status"
          searchPlaceholder="Search content..." searchLabel="Search CMS content" pageIds={pageIds} busy={busy} onBulkUpdate={handleBulk}
        />
      )}
      {showForm && canWrite && token && (
        <BlogFormPanel
          token={token} isSuperAdmin={canPublish} editId={editId} form={form} fieldErrors={fieldErrors}
          onClearError={clearFieldError} onChange={setForm} onSubmit={handleSubmit} onCancel={() => guardAction(resetForm)}
          saving={busy} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })}
        />
      )}

      {initialLoading ? <StateBanner tone="loading" message="Loading content..." /> : blogs.length === 0 ? <StateBanner tone="empty" message="No content found." /> : (
        <div aria-busy={loading} className={`grid grid-cols-1 lg:grid-cols-2 gap-4 transition-opacity ${loading ? 'opacity-70' : ''}`}>
          {blogs.map((b) => (
            <BlogItemCard
              key={b._id}
              blog={b}
              isSuperAdmin={canPublish}
              canWrite={canWrite}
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
      {!initialLoading && <PaginationBar {...data.pagination} onPageChange={(p) => { sel.clearSelection(); pq.setPage(p); }} onLimitChange={(l) => { sel.clearSelection(); pq.setLimit(l); }} itemLabel="entries" />}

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
    </PermissionGate>
  );
}
