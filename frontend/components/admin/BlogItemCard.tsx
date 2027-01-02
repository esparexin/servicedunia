'use client';

import { KNOWLEDGE_TOPIC_LABELS } from '@servicedunia/contracts';
import { resolveAssetUrl, type Blog, type ContentStatus } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function BlogItemCard({
  blog,
  isSuperAdmin,
  canWrite = true,
  selected,
  onToggleSelect,
  onPreview,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  blog: Blog;
  isSuperAdmin: boolean;
  canWrite?: boolean;
  selected: boolean;
  onToggleSelect: () => void;
  onPreview: () => void;
  onEdit: (status: ContentStatus) => void;
  onToggleStatus: (next: ContentStatus) => void;
  onDelete: () => void;
}) {
  const status: ContentStatus = blog.status || (blog.isPublished ? 'PUBLISHED' : 'DRAFT');
  const canEdit = canWrite && (isSuperAdmin || status === 'DRAFT');

  return (
    <SectionCard className="flex flex-col sm:flex-row gap-3">
      {blog.image && (
        <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full sm:w-24 h-24 sm:h-20 object-cover rounded-lg flex-shrink-0" />
      )}
      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isSuperAdmin && (
              <input type="checkbox" aria-label={`Select ${blog.title}`} checked={selected} onChange={onToggleSelect} className="w-4 h-4 accent-[var(--brand-primary)] shrink-0" />
            )}
            <h2 className="font-bold text-sm text-[var(--brand-primary)] truncate">{blog.title}</h2>
          </div>
          <StatusBadge tone={status === 'PUBLISHED' ? 'success' : status === 'ARCHIVED' ? 'warning' : 'neutral'}>{status}</StatusBadge>
        </div>
        <p className="text-[11px] font-bold uppercase text-slate-500">
          {(blog.contentType || 'blog').replace('_', ' ')}
          {blog.topic ? ` · ${KNOWLEDGE_TOPIC_LABELS[blog.topic] || blog.topic}` : ''}
        </p>
        <p className="text-xs text-[var(--brand-muted)] line-clamp-2">{blog.excerpt || blog.content.replace(/<[^>]+>/g, '').slice(0, 100)}</p>
        <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
          <Button variant="ghost" size="sm" onClick={onPreview}>Preview</Button>
          <Button variant="outline" size="sm" disabled={!canEdit} onClick={() => onEdit(status)}>Edit</Button>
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
