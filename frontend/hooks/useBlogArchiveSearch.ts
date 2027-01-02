'use client';

import { useEffect, useState } from 'react';
import { EMPTY_PAGINATION, type Blog, type PaginatedList, type PaginationMeta } from '@/lib/api';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { filterPublishedGuides } from '@/lib/relatedServices';

export function useBlogArchiveSearch({
  initialBlogs,
  initialPagination,
  initialPage,
  selectedType,
  selectedTopic,
  selectedOs = '',
  selectedBrand = '',
  selectedSymptom = '',
  query,
  page,
  fetchPage,
}: {
  initialBlogs: Blog[];
  initialPagination?: PaginationMeta;
  initialPage: number;
  selectedType: string;
  selectedTopic: string;
  selectedOs?: string;
  selectedBrand?: string;
  selectedSymptom?: string;
  query: string;
  page: number;
  fetchPage: (params: {
    page: number;
    limit: number;
    contentType?: string;
    topic?: string;
    os?: string;
    brand?: string;
    symptom?: string;
    q?: string;
  }) => Promise<{ data: PaginatedList<Blog> }>;
}) {
  const debouncedQuery = useDebouncedValue(query.trim());
  const visibleInitial = initialBlogs.filter((b) => b.navVisible !== false);
  const [remote, setRemote] = useState<{ key: string; items: Blog[]; pagination: PaginationMeta } | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);

  const isUnfiltered =
    selectedType === 'all' && !selectedTopic && !selectedOs && !selectedBrand && !selectedSymptom && !debouncedQuery;
  const isDefaultView = isUnfiltered && !query.trim() && page === initialPage;
  const filterKey = `${selectedType}|${selectedTopic}|${selectedOs}|${selectedBrand}|${selectedSymptom}|${debouncedQuery}|${page}`;
  const hasStructuredFilter = Boolean(selectedTopic || selectedOs || selectedBrand || selectedSymptom);
  const fallbackFiltered = !hasStructuredFilter ? filterPublishedGuides(visibleInitial, selectedType, query) : visibleInitial;
  const blogs = isDefaultView ? visibleInitial : (remote?.key === filterKey ? remote.items : fallbackFiltered);
  const pagination = isDefaultView
    ? (initialPagination || { ...EMPTY_PAGINATION, total: visibleInitial.length })
    : (remote?.key === filterKey ? remote.pagination : { ...EMPTY_PAGINATION, total: blogs.length });
  const loading = !isDefaultView && loadingKey === filterKey;

  useEffect(() => {
    if (isDefaultView) return;
    let cancelled = false;
    Promise.resolve()
      .then(() => {
        if (!cancelled) setLoadingKey(filterKey);
        return fetchPage({
          page,
          limit: 20,
          contentType: selectedType === 'all' ? undefined : selectedType,
          topic: selectedTopic || undefined,
          os: selectedOs || undefined,
          brand: selectedBrand || undefined,
          symptom: selectedSymptom || undefined,
          q: debouncedQuery || undefined,
        });
      })
      .then((res) => {
        if (!cancelled) {
          setRemote({
            key: filterKey,
            items: (res.data.items || []).filter((b) => b.navVisible !== false),
            pagination: res.data.pagination || EMPTY_PAGINATION,
          });
        }
      })
      .catch(() => {
        // Retain local fallback subset on transient network error
      })
      .finally(() => {
        if (!cancelled) setLoadingKey((prev) => (prev === filterKey ? null : prev));
      });
    return () => { cancelled = true; };
  }, [debouncedQuery, fetchPage, filterKey, isDefaultView, page, selectedBrand, selectedOs, selectedSymptom, selectedTopic, selectedType]);

  return { visibleInitial, isUnfiltered, isDefaultView, blogs, pagination, loading, debouncedQuery };
}
