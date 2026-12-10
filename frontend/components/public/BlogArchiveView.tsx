'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ANALYTICS_EVENTS } from '@servicedunia/contracts';
import { getBlogs, resolveAssetUrl, type Blog } from '@/lib/api';
import { trackConversionEvent } from '@/lib/analytics';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { StatusBadge } from '@/components/ui/StatusBadge';

const TYPE_FILTERS: FilterOption[] = [
  { label: 'All Guides', value: 'all' },
  { label: 'Blog', value: 'blog' },
  { label: 'Knowledge Base', value: 'knowledge_base' },
  { label: 'Troubleshooting', value: 'troubleshooting' },
];

export function BlogArchiveView({ initialBlogs }: { initialBlogs: Blog[] }) {
  const [query, setQuery] = useState('');
  const [contentType, setContentType] = useState('all');
  const [selectedTag, setSelectedTag] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 250);
  const shouldFetch = Boolean(debouncedQuery || contentType !== 'all' || selectedTag);

  const availableTags = useMemo(
    () => Array.from(new Set(initialBlogs.flatMap((b) => b.tags || []).filter(Boolean))).slice(0, 12),
    [initialBlogs],
  );

  const { data: queriedBlogs, loading } = useAsyncResource(
    () => {
      const qs = new URLSearchParams();
      if (debouncedQuery) qs.set('q', debouncedQuery);
      if (contentType !== 'all') qs.set('contentType', contentType);
      if (selectedTag) qs.set('tag', selectedTag);
      return getBlogs(qs.toString()).then((res) => res.data);
    },
    initialBlogs,
    [debouncedQuery, contentType, selectedTag],
    shouldFetch,
  );

  const items = shouldFetch ? queriedBlogs : initialBlogs;

  useEffect(() => {
    if (!debouncedQuery) return;
    trackConversionEvent(ANALYTICS_EVENTS.ARCHIVE_SEARCH, { placement: 'blog_archive', contentType });
  }, [debouncedQuery, contentType]);

  return (
    <div className="space-y-6">
      <SearchFilterBar
        query={query}
        onQueryChange={setQuery}
        placeholder="Search published articles, guides, and archives..."
        searchLabel="Search knowledge base and blog"
        filters={TYPE_FILTERS}
        activeFilter={contentType}
        onFilterChange={setContentType}
      />

      {availableTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600">Tags:</span>
          {availableTags.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(active ? '' : tag)}
                className={`px-3 py-1.5 rounded-md font-semibold border transition-colors min-h-[36px] ${
                  active ? 'bg-[var(--brand-primary)] text-white border-[var(--brand-primary)]' : 'bg-white text-slate-700 border-slate-200 hover:border-[var(--brand-primary)]'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p role="status" className="text-center py-8 text-[var(--brand-primary)] font-semibold">Searching published resources...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-slate-600 bg-white border border-slate-200 rounded-xl">
          <p className="text-base font-medium">No published articles match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {items.map((blog) => (
            <Link key={blog._id} href={`/blog/${blog.slug}`} className="card-glow border border-slate-200 rounded-xl overflow-hidden flex flex-col group">
              {blog.image && (
                <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full h-40 object-cover border-b border-slate-100" />
              )}
              <div className="p-5 flex flex-col gap-2 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge tone="info">{(blog.contentType || 'blog').replace('_', ' ')}</StatusBadge>
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">{blog.title}</h2>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed line-clamp-2">{blog.excerpt}</p>
                {blog.tags && blog.tags.length > 0 && (
                  <p className="text-[11px] font-medium text-slate-500">{blog.tags.slice(0, 3).map((t) => `#${t}`).join(' · ')}</p>
                )}
                <span className="text-[var(--brand-primary)] text-xs sm:text-sm font-semibold mt-auto group-hover:underline">Read Guide</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
