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
                className={`px-3 py-1.5 rounded-full font-semibold border transition-colors min-h-[36px] ${
                  active ? 'bg-blue-900 text-white border-blue-900' : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <p role="status" className="text-center py-8 text-blue-700 font-semibold animate-pulse">Searching published resources...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-12 text-slate-600 bg-white border border-slate-200 rounded-2xl">
          <p className="text-base font-medium">No published articles match your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {items.map((blog) => (
            <Link key={blog._id} href={`/blog/${blog.slug}`} className="card-glow border border-blue-100 rounded-2xl overflow-hidden flex flex-col group hover:border-orange-200">
              {blog.image ? (
                <img src={resolveAssetUrl(blog.image)} alt={blog.title} className="w-full h-40 object-cover" />
              ) : (
                <div className="bg-gradient-to-br from-blue-50 to-orange-50 h-40 flex items-center justify-center text-4xl" aria-hidden="true">📖</div>
              )}
              <div className="p-4 sm:p-5 flex flex-col gap-2 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge tone="info">{(blog.contentType || 'blog').replace('_', ' ')}</StatusBadge>
                  {blog.status === 'ARCHIVED' && <StatusBadge tone="warning">Archive</StatusBadge>}
                </div>
                <h2 className="text-base sm:text-lg font-bold text-blue-900 group-hover:text-orange-600 transition-colors leading-snug line-clamp-2">{blog.title}</h2>
                <p className="text-slate-600 text-xs sm:text-sm leading-relaxed line-clamp-2">{blog.excerpt}</p>
                {blog.tags && blog.tags.length > 0 && (
                  <p className="text-[11px] font-medium text-slate-500">{blog.tags.slice(0, 3).map((t) => `#${t}`).join(' · ')}</p>
                )}
                <span className="text-orange-700 text-xs sm:text-sm font-bold mt-auto">Read Guide →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
