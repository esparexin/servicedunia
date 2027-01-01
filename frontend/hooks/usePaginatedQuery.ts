'use client';

import { useCallback, useEffect, useState } from 'react';
import { PAGINATION_DEFAULTS } from '@servicedunia/contracts';
import { SEARCH_DEBOUNCE_MS } from './useDebouncedValue';

export interface PaginatedQueryOptions<F extends Record<string, string>> {
  initialFilters: F;
  initialLimit?: number;
  initialSortBy?: string;
  initialSortOrder?: 'asc' | 'desc';
  debounceMs?: number;
}

export interface CommittedSearchPage {
  debouncedQuery: string;
  page: number;
}

/** Pure transition used when a debounced query settles: commits normalized query and resets page to 1 atomically. */
export function commitDebouncedSearch(prev: CommittedSearchPage, rawQuery: string): CommittedSearchPage {
  const nextQuery = rawQuery.trim();
  return prev.debouncedQuery === nextQuery ? prev : { debouncedQuery: nextQuery, page: 1 };
}

/**
 * Centralized state for server-side search, filter, sort, and pagination.
 * Debounces search input changes and resets `page` to 1 atomically when committed
 * so typing on `page > 1` never triggers duplicate stale-query requests.
 */
export function usePaginatedQuery<F extends Record<string, string>>({
  initialFilters,
  initialLimit = PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  initialSortBy = '',
  initialSortOrder = 'desc',
  debounceMs = SEARCH_DEBOUNCE_MS,
}: PaginatedQueryOptions<F>) {
  const [limit, setLimitState] = useState(initialLimit);
  const [query, setQueryState] = useState('');
  const [committed, setCommitted] = useState<CommittedSearchPage>({ debouncedQuery: '', page: 1 });
  const [filters, setFilters] = useState<F>(initialFilters);
  const [sortBy, setSortByState] = useState(initialSortBy);
  const [sortOrder, setSortOrderState] = useState<'asc' | 'desc'>(initialSortOrder);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === committed.debouncedQuery) return;
    const timer = window.setTimeout(() => {
      setCommitted((prev) => commitDebouncedSearch(prev, trimmed));
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [query, committed.debouncedQuery, debounceMs]);

  const setPage = useCallback((nextPage: number) => {
    setCommitted((prev) => (prev.page === nextPage ? prev : { ...prev, page: nextPage }));
  }, []);

  const setQuery = useCallback((next: string) => {
    setQueryState(next);
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(next);
    setCommitted((prev) => ({ ...prev, page: 1 }));
  }, []);

  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCommitted((prev) => ({ ...prev, page: 1 }));
  }, []);

  const setSort = useCallback((nextSortBy: string, nextSortOrder?: 'asc' | 'desc') => {
    setSortByState(nextSortBy);
    if (nextSortOrder) setSortOrderState(nextSortOrder);
    setCommitted((prev) => ({ ...prev, page: 1 }));
  }, []);

  const resetAll = useCallback(() => {
    setQueryState('');
    setFilters(initialFilters);
    setCommitted({ debouncedQuery: '', page: 1 });
  }, [initialFilters]);

  return {
    page: committed.page,
    limit,
    query,
    debouncedQuery: committed.debouncedQuery,
    filters,
    sortBy,
    sortOrder,
    setPage,
    setLimit,
    setQuery,
    setFilter,
    setSort,
    resetAll,
  };
}
