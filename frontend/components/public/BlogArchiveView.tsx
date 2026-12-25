'use client';

import { useState } from 'react';
import Link from 'next/link';
import { resolveAssetUrl, type Blog } from '@/lib/api';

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
  const needle = query.trim().toLowerCase();
  const filtered = visibleBlogs.filter((b) => {
    const matchesType = selectedType === 'all' || (b.contentType || 'blog') === selectedType;
    if (!matchesType) return false;
    if (!needle) return true;
    return (
      b.title.toLowerCase().includes(needle) ||
      (b.excerpt || '').toLowerCase().includes(needle) ||
      (b.tags || []).some((t) => t.toLowerCase().includes(needle))
    );
  });

  if (unavailable && visibleBlogs.length === 0) {
    return (
      <StateBanner
        tone="warning"
        message="Knowledge Base guides are temporarily refreshing. Please try again in a moment."
        submessage="గైడ్స్ తాత్కాలికంగా లోడ్ అవ్వడం లేదు. దయచేసి కాసేపటి తర్వాత మళ్లీ ప్రయత్నించండి."
      />
    );
  }

  if (visibleBlogs.length === 0) {
    return <p className="text-center py-10 text-slate-600 text-sm">No published articles available yet.</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-[var(--brand-border)] rounded-xl p-3.5 sm:p-4">
        <div role="group" aria-label="Filter guides by type" className="flex flex-wrap gap-2">
          {FILTER_OPTIONS.map((opt) => {
            const active = selectedType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedType(opt.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold border transition-colors ${
                  active
                    ? 'border-[var(--brand-primary)] bg-[var(--brand-primary-light)] text-[var(--brand-primary)]'
                    : 'border-[var(--brand-border)] bg-white text-[var(--brand-text)] hover:border-[var(--brand-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        <div className="w-full sm:w-64">
          <label htmlFor="archive-guide-filter" className="visually-hidden">Search repair guides</label>
          <input
            id="archive-guide-filter"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by symptom, brand, topic..."
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-[var(--brand-border)] text-sm text-[var(--brand-text)] bg-[var(--brand-bg)]"
          />
        </div>
      </div>

      <p role="status" aria-live="polite" className="text-xs sm:text-sm text-[var(--brand-muted)]">
        Showing {filtered.length} of {visibleBlogs.length} published guides
      </p>

      {filtered.length === 0 ? (
        <p className="text-center py-8 text-slate-600 text-sm bg-white border border-[var(--brand-border)] rounded-xl">
          No guides match your filter. Try clearing the search or selecting All Guides.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((blog) => (
            <Link
              key={blog._id}
              href={`/blog/${blog.slug}`}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col group hover:border-[var(--brand-primary)] transition-colors"
            >
              {blog.image && (
                <img
                  src={resolveAssetUrl(blog.image)}
                  alt={blog.imageAlt?.trim() || `${blog.title} — ServiceDunia Repair Guide`}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-44 object-cover border-b border-slate-100"
                />
              )}
              <div className="p-5 flex flex-col gap-2 flex-1">
                <span className="text-xs font-semibold text-[var(--brand-primary)]">
                  {TYPE_LABELS[blog.contentType || 'blog'] || 'Guide'}
                </span>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-[var(--brand-primary)] transition-colors leading-snug line-clamp-2">
                  {blog.title}
                </h2>
                {blog.excerpt && <p className="text-slate-600 text-sm leading-relaxed line-clamp-2">{blog.excerpt}</p>}
                {blog.tags && blog.tags.length > 0 && (
                  <p className="text-xs text-slate-500">{blog.tags.slice(0, 3).map((t) => `#${t}`).join(' · ')}</p>
                )}
                <span className="text-[var(--brand-primary)] text-xs sm:text-sm font-semibold mt-auto pt-2 group-hover:underline">
                  Read Guide →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
