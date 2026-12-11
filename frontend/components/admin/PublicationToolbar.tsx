'use client';

import type { ContentStatus, PublicationEntityType } from '@servicedunia/contracts';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { BulkPublicationBar, PUBLICATION_STATUS_FILTERS } from './BulkPublicationBar';

export interface ToolbarPaginationState<F extends Record<string, string>> {
  query: string;
  setQuery: (value: string) => void;
  filters: F;
  setFilter: <K extends keyof F>(key: K, value: F[K]) => void;
}

export interface ToolbarSelectionState {
  selectedIds: string[];
  togglePage: (ids: string[]) => void;
  clearSelection: () => void;
  isAllSelected: (ids: string[]) => boolean;
}

export function PublicationToolbar<F extends Record<string, string>>({
  token,
  entityType,
  isSuperAdmin,
  pq,
  sel,
  statusKey,
  searchPlaceholder,
  searchLabel,
  pageIds,
  busy,
  onBulkUpdate,
}: {
  token: string;
  entityType: PublicationEntityType;
  isSuperAdmin: boolean;
  pq: ToolbarPaginationState<F>;
  sel: ToolbarSelectionState;
  statusKey: keyof F;
  searchPlaceholder: string;
  searchLabel: string;
  pageIds: string[];
  busy: boolean;
  onBulkUpdate: (status: ContentStatus) => Promise<void>;
}) {
  return (
    <div className="space-y-3">
      <SearchFilterBar
        query={pq.query}
        onQueryChange={(v) => { sel.clearSelection(); pq.setQuery(v); }}
        placeholder={searchPlaceholder}
        searchLabel={searchLabel}
        filters={PUBLICATION_STATUS_FILTERS}
        activeFilter={pq.filters[statusKey]}
        onFilterChange={(v) => { sel.clearSelection(); pq.setFilter(statusKey, v as F[keyof F]); }}
      />
      <BulkPublicationBar
        token={token}
        entityType={entityType}
        isSuperAdmin={isSuperAdmin}
        pageIds={pageIds}
        selectedIds={sel.selectedIds}
        allSelected={sel.isAllSelected(pageIds)}
        busy={busy}
        onTogglePage={() => sel.togglePage(pageIds)}
        onClear={sel.clearSelection}
        onBulkUpdate={onBulkUpdate}
      />
    </div>
  );
}
