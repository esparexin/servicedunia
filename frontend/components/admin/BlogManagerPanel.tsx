'use client';

import { useState } from 'react';
import {
  adminCreateBlog,
  adminDeleteBlog,
  adminGetBlogs,
  adminUpdateBlog,
  resolveAssetUrl,
  type Blog,
} from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { BlogFormPanel, EMPTY_BLOG_FORM, type BlogFormValues } from './BlogFormPanel';

export function BlogManagerPanel() {
  const { token } = useAdminAuth();
  const [form, setForm] = useState<BlogFormValues>(EMPTY_BLOG_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Blog | null>(null);
  const [notice, setNotice] = useState<{ tone: 'success' | 'error'; message: string } | null>(null);

  const { data: blogs, loading, error, reload } = useAsyncResource(
    () => adminGetBlogs(token || '').then((res) => res.data),
    [] as Blog[],
    [token],
    Boolean(token),
  );

  const resetForm = () => {
    setForm(EMPTY_BLOG_FORM);
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setNotice(null);
    try {
      if (editId) await adminUpdateBlog(token, editId, form);
      else await adminCreateBlog(token, form);
      setNotice({ tone: 'success', message: `Post ${editId ? 'updated' : 'created'} successfully.` });
      resetForm();
      reload();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Failed to save post.' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!token || !pendingDelete) return;
    setSaving(true);
    try {
      await adminDeleteBlog(token, pendingDelete._id);
      setNotice({ tone: 'success', message: `Post "${pendingDelete.title}" deleted.` });
      setPendingDelete(null);
      reload();
    } catch (err: unknown) {
      setNotice({ tone: 'error', message: err instanceof Error ? err.message : 'Failed to delete post.' });
    } finally {
      setSaving(false);
    }
  };

  const filtered = blogs.filter((b) => b.title.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Manage Blog</h1>
          <p className="text-slate-600 text-sm">Publish SEO-optimized articles and guides.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ New Post'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}

      {!showForm && <SearchFilterBar query={searchTerm} onQueryChange={setSearchTerm} placeholder="Search posts..." searchLabel="Search blog posts" />}

      {showForm && token && (
        <BlogFormPanel token={token} editId={editId} form={form} onChange={setForm} onSubmit={handleSubmit} onCancel={resetForm} saving={saving} onUploadError={(msg) => setNotice({ tone: 'error', message: msg })} />
      )}

      {loading ? (
        <StateBanner tone="loading" message="Loading blog posts..." />
      ) : filtered.length === 0 ? (
        <StateBanner tone="empty" message="No blog posts found." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((b) => (
            <SectionCard key={b._id} className="flex flex-col sm:flex-row gap-4">
              {b.image && <img src={resolveAssetUrl(b.image)} alt={b.title} className="w-full sm:w-28 h-28 object-cover rounded-xl flex-shrink-0" />}
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h2 className="font-extrabold text-blue-900 text-base line-clamp-1">{b.title}</h2>
                  <StatusBadge tone={b.isPublished ? 'success' : 'neutral'}>{b.isPublished ? 'Published' : 'Draft'}</StatusBadge>
                </div>
                <p className="text-slate-600 text-sm line-clamp-2 mb-2">{b.excerpt || b.content.replace(/<[^>]+>/g, '').slice(0, 100)}</p>
                <p className="text-xs text-blue-700 font-semibold mb-3">By {b.author || 'ServiceDunia Team'}</p>
                <div className="flex gap-2 mt-auto">
                  <Button variant="secondary" size="sm" onClick={() => { setEditId(b._id); setForm({ title: b.title, content: b.content, excerpt: b.excerpt || '', seoTitle: b.seoTitle || '', seoDescription: b.seoDescription || '', author: b.author || 'ServiceDunia Team', image: b.image || '', isPublished: b.isPublished ?? true }); setShowForm(true); }}>Edit</Button>
                  <Button variant="danger" size="sm" onClick={() => setPendingDelete(b)}>Delete</Button>
                </div>
              </div>
            </SectionCard>
          ))}
        </div>
      )}

      <ConfirmDialog open={Boolean(pendingDelete)} title="Delete Post" message={`Delete post "${pendingDelete?.title || ''}"?`} confirmLabel="Delete" loading={saving} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
