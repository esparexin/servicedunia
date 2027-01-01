'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ANALYTICS_EVENTS } from '@servicedunia/contracts';
import type { Blog } from '@/lib/api';
import { trackConversionEvent } from '@/lib/analytics';
import { filterPublishedGuides } from '@/lib/relatedServices';
import { CardMediaThumb } from '@/components/public/CardMediaThumb';
import { StateBanner } from '@/components/ui/StateBanner';

const TYPE_LABELS: Record<string, string> = {
  blog: 'Article',
  knowledge_base: 'Knowledge Base',
  troubleshooting: 'Troubleshooting',
};

const FILTER_OPTIONS = [
  { id: 'all', label: 'All Guides' },
  { id: 'troubleshooting', label: 'Troubleshooting' },
  { id: 'knowledge_base', label: 'Knowledge Base' },
  { id: 'blog', label: 'Articles' },
] as const;

export function BlogArchiveView({ initialBlogs, unavailable = false }: { initialBlogs: Blog[]; unavailable?: boolean }) {
  const [selectedType, setSelectedType] = useState<string>('all');
  const [query, setQuery] = useState('');
  const visibleBlogs = initialBlogs.filter((b) => b.navVisible !== false);
  const filtered = filterPublishedGuides(visibleBlogs, selectedType, query);

  useEffect(() => {
    if (query.trim().length < 2) return;
    const timer = window.setTimeout(() => {
      // Never transmit raw user query text to avoid inadvertent PII leakage.
      trackConversionEvent(ANALYTICS_EVENTS.ARCHIVE_SEARCH, {
        placement: 'blog_archive',
        contentType: selectedType,
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [query, selectedType]);

  if (unavailable && visibleBlogs.length === 0) {
    return (
      <StateBanner
        tone="warning"
        message="Guides are temporarily refreshing. Please try again in a moment."
        submessage="గైడ్స్ తాత్కాలికంగా లోడ్ అవ్వడం లేదు. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి."
      />
    );
  }

  if (visibleBlogs.length === 0) {
    return <p className="py-10 text-[var(--brand-muted)] text-sm">No published guides available yet.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 md:gap-4 md:border-b md:border-[var(--brand-border)]">
        <div
          role="group"
          aria-label="Filter guides by type"
          className="flex flex-nowrap items-center gap-x-4 sm:gap-x-5 overflow-x-auto border-b border-[var(--brand-border)] md:border-b-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = selectedType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedType(opt.id)}
                className={`min-h-[44px] py-2.5 text-[13px] sm:text-sm whitespace-nowrap shrink-0 border-b-2 -mb-px transition-colors ${
                  active
                    ? 'border-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold'
                    : 'border-transparent text-[var(--brand-muted)] hover:text-[var(--brand-text)] font-medium'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72 pb-1.5 flex items-center gap-1 border-b border-[var(--brand-border-strong)] md:border-b-0 focus-within:border-[var(--brand-primary)]">
          <label htmlFor="archive-guide-filter" className="visually-hidden">Search repair guides</label>
          <input
            id="archive-guide-filter"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search symptoms, brands, topics..."
            className="w-full min-h-[44px] py-2 text-sm text-[var(--brand-text)] placeholder:text-[var(--brand-muted)] bg-transparent focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-xs font-medium text-[var(--brand-muted)] hover:text-[var(--brand-text)] shrink-0"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <p role="status" aria-live="polite" className="visually-hidden">
        {filtered.length} {filtered.length === 1 ? 'guide' : 'guides'} available
      </p>

      {filtered.length === 0 ? (
        <div className="py-10 space-y-3 text-sm text-[var(--brand-muted)]">
          <p>No guides match your search. Try another keyword or view all guides.</p>
          <button type="button" onClick={() => { setSelectedType('all'); setQuery(''); }} className="min-h-[44px] inline-flex items-center font-semibold text-[var(--brand-primary)] hover:underline">
            Show all guides
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[var(--brand-border)]">
          {filtered.map((blog) => (
            <li key={blog._id}>
              <Link href={`/blog/${blog.slug}`} className="group py-5 sm:py-6 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
                <CardMediaThumb
                  images={blog.images}
                  legacyUrl={blog.image}
                  legacyAlt={blog.imageAlt}
                  fallbackAlt={`${blog.title} — ServiceDunia Repair Guide`}
                  widths={[480, 768]}
                  sizes="(max-width: 640px) 100vw, 224px"
                  containerClass="w-full sm:w-48 md:w-56 shrink-0 aspect-[16/10] overflow-hidden rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)]/70"
                />
                <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="text-xs font-medium text-[var(--brand-muted)] flex flex-wrap items-center gap-x-2">
                      <span className="font-semibold text-[var(--brand-primary)]">{TYPE_LABELS[blog.contentType || 'blog'] || 'Guide'}</span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={blog.createdAt}>{new Date(blog.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold text-[var(--brand-text)] group-hover:text-[var(--brand-primary)] group-hover:underline decoration-1 underline-offset-4 leading-snug text-balance">
                      {blog.title}
                    </h2>
                    {blog.excerpt && (
                      <p className="text-[var(--brand-muted)] text-sm sm:text-[15px] leading-relaxed line-clamp-2 text-pretty">{blog.excerpt}</p>
                    )}
                  </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
