'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ANALYTICS_EVENTS, KNOWLEDGE_TOPIC_LABELS } from '@servicedunia/contracts';
import { getBlogsPaginated, type Blog, type Brand, type PaginationMeta } from '@/lib/api';
import { trackConversionEvent } from '@/lib/analytics';
import { useBlogArchiveSearch } from '@/hooks/useBlogArchiveSearch';
import { BlogArchiveFilters } from '@/components/public/BlogArchiveFilters';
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
  initialBlogs, initialPagination, initialPage = 1, brands = [], unavailable = false,
}: {
  initialBlogs: Blog[]; initialPagination?: PaginationMeta; initialPage?: number; brands?: Brand[]; unavailable?: boolean;
}) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('');
  const [selectedOs, setSelectedOs] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [selectedSymptom, setSelectedSymptom] = useState<string>('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(initialPage);
  const { visibleInitial, isUnfiltered, isDefaultView, blogs, pagination, loading, debouncedQuery } = useBlogArchiveSearch({
    initialBlogs, initialPagination, initialPage, selectedType, selectedTopic, selectedOs, selectedBrand, selectedSymptom, query, page, fetchPage: getBlogsPaginated,
  });

  useEffect(() => {
    if (debouncedQuery.length < 2) return;
    // Never transmit raw user query text to avoid inadvertent PII leakage.
    trackConversionEvent(ANALYTICS_EVENTS.ARCHIVE_SEARCH, { placement: 'blog_archive', contentType: selectedType });
  }, [debouncedQuery, selectedType]);

  if (unavailable && visibleInitial.length === 0) {
    return (
      <StateBanner
        tone="warning"
        message="Guides are temporarily refreshing. Please try again in a moment."
        submessage="గైడ్స్ తాత్కాలికంగా లోడ్ అవ్వడం లేదు. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి."
      />
    );
  }
  if (visibleInitial.length === 0 && isDefaultView) return <p className="py-10 text-[var(--brand-muted)] text-sm">No published guides available yet.</p>;

  const resetAll = () => {
    setSelectedType('all'); setSelectedTopic(''); setSelectedOs(''); setSelectedBrand(''); setSelectedSymptom(''); setQuery(''); setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2 lg:gap-4 lg:border-b lg:border-[var(--brand-border)]">
        <div role="group" aria-label="Filter guides by type" className="flex flex-nowrap items-center gap-x-4 sm:gap-x-5 overflow-x-auto border-b border-[var(--brand-border)] lg:border-b-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selectedType === opt.id}
              onClick={() => { setSelectedType(opt.id); setPage(1); }}
              className={
                'min-h-[44px] py-2.5 text-[13px] sm:text-sm whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ' +
                (selectedType === opt.id
                  ? 'border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                  : 'border-transparent text-[var(--brand-muted)] hover:text-[var(--brand-text)] font-medium')
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
        <BlogArchiveFilters
          topicLabels={KNOWLEDGE_TOPIC_LABELS}
          brands={brands}
          selectedTopic={selectedTopic}
          selectedOs={selectedOs}
          selectedBrand={selectedBrand}
          selectedSymptom={selectedSymptom}
          query={query}
          onTopicChange={(v) => { setSelectedTopic(v); setPage(1); }}
          onOsChange={(v) => { setSelectedOs(v); setPage(1); }}
          onBrandChange={(v) => { setSelectedBrand(v); setPage(1); }}
          onSymptomChange={(v) => { setSelectedSymptom(v); setPage(1); }}
          onQueryChange={(v) => { setQuery(v); setPage(1); }}
        />
      </div>

      <p role="status" aria-live="polite" className="visually-hidden">
        {loading ? 'Updating guides' : `${blogs.length} ${blogs.length === 1 ? 'guide' : 'guides'} available`}
      </p>

      {blogs.length === 0 ? (
        <div className="py-10 space-y-3 text-sm text-[var(--brand-muted)]">
          <p>No guides match your search. Try another keyword or view all guides.</p>
          <button type="button" onClick={resetAll} className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">Show all guides</button>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-[var(--brand-border)]">
            {blogs.map((blog) => (
              <li key={blog._id}>
                <Link href={`/blog/${blog.slug}`} className="group py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                  <CardMediaThumb
                    images={blog.images} legacyUrl={blog.image} legacyAlt={blog.imageAlt}
                    fallbackAlt={`${blog.title} — ServiceDunia Repair Guide`} widths={[480, 768]} sizes="(max-width: 640px) 100vw, 224px"
                    containerClass="w-full sm:w-48 md:w-56 shrink-0 aspect-[16/10] overflow-hidden rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)]/70"
                  />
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
                <button
                  type="button"
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  className="min-h-[44px] px-3 font-medium text-[var(--brand-primary)] disabled:text-[var(--brand-muted)] disabled:opacity-50"
                >
                  Next
                </button>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
