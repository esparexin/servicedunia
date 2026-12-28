'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { KNOWLEDGE_TOPIC_LABELS } from '@servicedunia/contracts';
import { EMPTY_PAGINATION, getBlogsPaginated, type Blog, type PaginationMeta } from '@/lib/api';
import { filterPublishedGuides } from '@/lib/relatedServices';
import { CardMediaThumb } from '@/components/public/CardMediaThumb';
import { StateBanner } from '@/components/ui/StateBanner';

const TYPE_LABELS: Record<string, string> = { blog: 'Article', knowledge_base: 'Knowledge Base', troubleshooting: 'Troubleshooting' };
const FILTER_OPTIONS = [
  { id: 'all', label: 'All Guides' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'knowledge_base', label: 'Knowledge Base' },
  { id: 'blog', label: 'Articles' },
] as const;

export function BlogArchiveView({
  initialBlogs,
  initialPagination,
  initialPage = 1,
  unavailable = false,
}: {
  initialBlogs: Blog[];
  initialPagination?: PaginationMeta;
  initialPage?: number;
  unavailable?: boolean;
}) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(initialPage);
  const visibleInitial = initialBlogs.filter((b) => b.navVisible !== false);
  const [remote, setRemote] = useState<{ key: string; items: Blog[]; pagination: PaginationMeta } | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const isUnfiltered = selectedType === 'all' && !selectedTopic && !query.trim();
  const isDefaultView = isUnfiltered && page === initialPage;
  const filterKey = `${selectedType}|${selectedTopic}|${query.trim()}|${page}`;
  const fallbackFiltered = !selectedTopic ? filterPublishedGuides(visibleInitial, selectedType, query) : visibleInitial;
  const blogs = isDefaultView ? visibleInitial : (remote?.key === filterKey ? remote.items : fallbackFiltered);
  const pagination = isDefaultView
    ? (initialPagination || { ...EMPTY_PAGINATION, total: visibleInitial.length })
    : (remote?.key === filterKey ? remote.pagination : { ...EMPTY_PAGINATION, total: blogs.length });
  const loading = !isDefaultView && loadingKey === filterKey;

  useEffect(() => {
    if (isDefaultView) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingKey(filterKey);
      try {
        const res = await getBlogsPaginated({
          page,
          limit: 20,
          contentType: selectedType === 'all' ? undefined : selectedType,
          topic: selectedTopic || undefined,
          q: query.trim() || undefined,
        });
        if (!cancelled) {
          setRemote({
            key: filterKey,
            items: (res.data.items || []).filter((b) => b.navVisible !== false),
            pagination: res.data.pagination || EMPTY_PAGINATION,
          });
        }
      } catch {
        // Retain local fallback subset on transient network error
      } finally {
        if (!cancelled) setLoadingKey((prev) => (prev === filterKey ? null : prev));
      }
    }, query ? 220 : 0);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [filterKey, isDefaultView, page, query, selectedTopic, selectedType]);

  if (unavailable && visibleInitial.length === 0) {
    return (
      <StateBanner
        tone="warning"
        message="Guides are temporarily refreshing. Please try again in a moment."
        submessage="గైడ్స్ తాత్కాలికంగా లోడ్ అవ్వడం లేదు. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి."
      />
    );
  }
  if (visibleInitial.length === 0 && isDefaultView) {
    return <p className="py-10 text-[var(--brand-muted)] text-sm">No published guides available yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 md:gap-4 md:border-b md:border-[var(--brand-border)]">
        <div role="group" aria-label="Filter guides by type" className="flex flex-nowrap items-center gap-x-4 sm:gap-x-5 overflow-x-auto border-b border-[var(--brand-border)] md:border-b-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_OPTIONS.map((opt) => {
            const active = selectedType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => { setSelectedType(opt.id); setPage(1); }}
                className={`min-h-[44px] py-2.5 text-[13px] sm:text-sm whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${active ? 'border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold' : 'border-transparent text-[var(--brand-muted)] hover:text-[var(--brand-text)] font-medium'}`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 md:pb-1">
          <label htmlFor="archive-topic-filter" className="visually-hidden">Filter by topic</label>
          <select id="archive-topic-filter" value={selectedTopic} onChange={(e) => { setSelectedTopic(e.target.value); setPage(1); }} className="min-h-[44px] py-2 text-sm text-[var(--brand-text)] bg-transparent border-b border-[var(--brand-border-strong)] md:border-b-0 focus:outline-none">
            <option value="">All Topics</option>
            {Object.entries(KNOWLEDGE_TOPIC_LABELS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
          <div className="relative w-full sm:w-64 flex items-center gap-1 border-b border-[var(--brand-border-strong)] md:border-b-0 focus-within:border-[var(--brand-primary)]">
            <label htmlFor="archive-guide-filter" className="visually-hidden">Search repair guides</label>
            <input id="archive-guide-filter" type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search symptoms, brands, topics..." className="w-full min-h-[44px] py-2 text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] bg-transparent focus:outline-none" />
            {query && (
              <button type="button" onClick={() => { setQuery(''); setPage(1); }} aria-label="Clear search" className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)] shrink-0">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <p role="status" aria-live="polite" className="visually-hidden">
        {loading ? 'Updating guides' : `${blogs.length} ${blogs.length === 1 ? 'guide' : 'guides'} available`}
      </p>

      {blogs.length === 0 ? (
        <div className="py-10 space-y-3 text-sm text-[var(--brand-muted)]">
          <p>No guides match your search. Try another keyword or view all guides.</p>
          <button type="button" onClick={() => { setSelectedType('all'); setSelectedTopic(''); setQuery(''); setPage(1); }} className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">
            Show all guides
          </button>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[var(--brand-border)]">
            {blogs.map((blog) => (
              <li key={blog._id}>
                <Link href={`/blog/${blog.slug}`} className="group py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                  <CardMediaThumb images={blog.images} legacyUrl={blog.image} legacyAlt={blog.imageAlt} fallbackAlt={`${blog.title} — ServiceDunia Repair Guide`} widths={[480, 768]} sizes="(max-width: 640px) 100vw, 224px" containerClass="w-full sm:w-48 md:w-56 shrink-0 aspect-[16/10] overflow-hidden rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)]/70" />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-medium text-[var(--brand-muted)] flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-[var(--brand-primary)]">{TYPE_LABELS[blog.contentType || 'blog'] || 'Guide'}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={blog.createdAt}>{new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] group-hover:underline decoration-1 underline-offset-4 leading-snug text-balance">{blog.title}</h2>
                    {blog.excerpt && <p className="text-[var(--brand-muted)] text-sm sm:text-[15px] leading-relaxed line-clamp-2 text-pretty">{blog.excerpt}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {pagination.pages > 1 && (
            <nav aria-label="Guides pagination" className="flex items-center justify-between border-t border-[var(--brand-border)] pt-4 text-sm">
              {isUnfiltered && pagination.page > 1 ? (
                <Link href={pagination.page - 1 <= 1 ? '/blog' : `/blog?page=${pagination.page - 1}`} className="min-h-[44px] inline-flex items-center px-3 font-medium text-[var(--brand-primary)] hover:underline">Previous</Link>
              ) : (
                <button type="button" disabled={pagination.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="min-h-[44px] px-3 font-medium text-[var(--brand-primary)] disabled:text-[var(--brand-muted)] disabled:opacity-50">Previous</button>
              )}
              <span className="text-xs text-[var(--brand-muted)]">Page {pagination.page} of {pagination.pages}</span>
              {isUnfiltered && pagination.page < pagination.pages ? (
                <Link href={`/blog?page=${pagination.page + 1}`} className="min-h-[44px] inline-flex items-center px-3 font-medium text-[var(--brand-primary)] hover:underline">Next</Link>
              ) : (
                <button type="button" disabled={pagination.page >= pagination.pages} onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} className="min-h-[44px] px-3 font-medium text-[var(--brand-primary)] disabled:text-[var(--brand-muted)] disabled:opacity-50">Next</button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
