'use client';

import { KNOWLEDGE_TOPIC_LABELS } from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog, type ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function BlogItemCard({
  blog,
  isSuperAdmin,
  selected,
  onToggleSelect,
  onPreview,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  blog: Blog;
  isSuperAdmin: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onPreview: () => void;
  onEdit: (status: ContentStatus) => void;
  onToggleStatus: (next: ContentStatus) => void;
  onDelete: () => void;
}) {
  const status: ContentStatus = blog.status || (blog.isPublished ? 'PUBLISHED' : 'DRAFT');
  const canEdit = isSuperAdmin || status === 'DRAFT';

  return (
    <SectionCard className="flex flex-col sm:flex-row gap-4">
      {blog.image && (
        <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full sm:w-28 h-28 object-cover rounded-xl flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div className="flex items-start gap-2 min-w-0">
            {isSuperAdmin && (
              <input type="checkbox" aria-label={`Select ${blog.title}`} checked={selected} onChange={onToggleSelect} className="mt-1" />
            )}
            <h2 className="font-extrabold text-blue-900 text-base line-clamp-1">{blog.title}</h2>
          </div>
          <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
        </div>
        <p className="text-[11px] font-bold uppercase text-slate-500 mb-1">
          {(blog.contentType || 'blog').replace('_', ' ')}
          {blog.topic ? ` · ${KNOWLEDGE_TOPIC_LABELS[blog.topic] || blog.topic}` : ''}
        </p>
        <p className="text-slate-600 text-sm line-clamp-2 mb-3">{blog.excerpt || blog.content.replace(/<[^>]+>/g, '').slice(0, 100)}</p>
        <div className="flex flex-wrap gap-2 mt-auto">
          <Button variant="ghost" size="sm" onClick={onPreview}>Preview</Button>
          <Button variant="secondary" size="sm" disabled={!canEdit} onClick={() => onEdit(status)}>Edit</Button>
          {isSuperAdmin && (
            <>
              <Button variant="ghost" size="sm" onClick={() => onToggleStatus(status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED')}>
                {status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
              </Button>
              {status !== 'ARCHIVED' && (
                <Button variant="ghost" size="sm" onClick={() => onToggleStatus('ARCHIVED')}>Archive</Button>
              )}
            </>
          )}
          <Button variant="danger" size="sm" disabled={!canEdit} onClick={onDelete}>Delete</Button>
        </div>
      </div>
    </SectionCard>
  );
}
