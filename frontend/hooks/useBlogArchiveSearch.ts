'use client';

import { useEffect, useState } from 'react';
import { EMPTY_PAGINATION, type Blog, type PaginatedList, type PaginationMeta } from '@/lib/api';
import { filterPublishedGuides } from '@/lib/relatedServices';

export function useBlogArchiveSearch({
  initialBlogs,
  initialPagination,
  initialPage,
  selectedType,
  selectedTopic,
  query,
  page,
  fetchPage,
}: {
  initialBlogs: Blog[];
  initialPagination?: PaginationMeta;
  initialPage: number;
  selectedType: string;
  selectedTopic: string;
  query: string;
  page: number;
  fetchPage: (params: { page: number; limit: number; contentType?: string; topic?: string; q?: string }) => Promise<{ data: PaginatedList<Blog> }>;
}) {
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
        const res = await fetchPage({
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
  }, [fetchPage, filterKey, isDefaultView, page, query, selectedTopic, selectedType]);

  return { visibleInitial, isUnfiltered, isDefaultView, blogs, pagination, loading };
}
