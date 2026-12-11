'use client';

import { useCallback, useState } from 'react';
import { PAGINATION_DEFAULTS } from '@servicedunia/contracts';
import { useDebouncedValue } from './useDebouncedValue';

export interface PaginatedQueryOptions<F extends Record<string, string>> {
  initialFilters: F;
  initialLimit?: number;
  initialSortBy?: string;
  initialSortOrder?: 'asc' | 'desc';
  debounceMs?: number;
}

/**
 * Centralized state for server-side search, filter, sort, and pagination.
 * Automatically resets `page` to 1 whenever search, filters, sorting, or page size change.
 */
export function usePaginatedQuery<F extends Record<string, string>>({
  initialFilters,
  initialLimit = PAGINATION_DEFAULTS.DEFAULT_LIMIT,
  initialSortBy = '',
  initialSortOrder = 'desc',
  debounceMs = 250,
}: PaginatedQueryOptions<F>) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);
  const [query, setQueryState] = useState('');
  const [filters, setFilters] = useState<F>(initialFilters);
  const [sortBy, setSortByState] = useState(initialSortBy);
  const [sortOrder, setSortOrderState] = useState<'asc' | 'desc'>(initialSortOrder);
  const debouncedQuery = useDebouncedValue(query.trim(), debounceMs);

  const setQuery = useCallback((next: string) => {
    setQueryState(next);
    setPage(1);
  }, []);

  const setLimit = useCallback((next: number) => {
    setLimitState(next);
    setPage(1);
  }, []);

  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  const setSort = useCallback((nextSortBy: string, nextSortOrder?: 'asc' | 'desc') => {
    setSortByState(nextSortBy);
    if (nextSortOrder) setSortOrderState(nextSortOrder);
    setPage(1);
  }, []);

  const resetAll = useCallback(() => {
    setQueryState('');
    setFilters(initialFilters);
    setPage(1);
  }, [initialFilters]);

  return {
    page,
    limit,
    query,
    debouncedQuery,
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
