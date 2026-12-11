'use client';

import { useCallback, useState } from 'react';

/** Manages page-scoped bulk selection IDs for admin publication workflows. */
export function useBulkSelection() {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleId = useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }, []);

  const togglePage = useCallback((pageIds: string[]) => {
    setSelectedIds((prev) => {
      const allSelected = pageIds.length > 0 && pageIds.every((id) => prev.includes(id));
      if (allSelected) return prev.filter((id) => !pageIds.includes(id));
      return Array.from(new Set([...prev, ...pageIds]));
    });
  }, []);

  const clearSelection = useCallback(() => setSelectedIds([]), []);

  const isSelected = useCallback((id: string) => selectedIds.includes(id), [selectedIds]);
  const isAllSelected = useCallback(
    (pageIds: string[]) => pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id)),
    [selectedIds],
  );

  return { selectedIds, toggleId, togglePage, clearSelection, isSelected, isAllSelected };
}
