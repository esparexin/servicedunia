'use client';

import type { ReactNode } from 'react';
import type { ContentStatus, PublicationEntityType } from '@servicedunia/contracts';
import { SearchFilterBar, type FilterOption } from '@/components/ui/SearchFilterBar';
import { BulkPublicationBar, PUBLICATION_STATUS_FILTERS } from './BulkPublicationBar';

export const ADMIN_SORT_OPTIONS: Record<string, FilterOption[]> = {
  SERVICE: [
    { label: 'Newest', value: 'createdAt' },
    { label: 'Title', value: 'title' },
    { label: 'Status', value: 'status' },
    { label: 'Popular', value: 'isPopular' },
  ],
  CATEGORY: [
    { label: 'Display Order', value: 'sortOrder' },
    { label: 'Name', value: 'name' },
    { label: 'Newest', value: 'createdAt' },
    { label: 'Status', value: 'status' },
  ],
  BLOG: [
    { label: 'Newest', value: 'createdAt' },
    { label: 'Title', value: 'title' },
    { label: 'Status', value: 'status' },
    { label: 'Type', value: 'contentType' },
  ],
  BRAND: [
    { label: 'Display Order', value: 'sortOrder' },
    { label: 'Name', value: 'name' },
    { label: 'Status', value: 'publicStatus' },
    { label: 'Newest', value: 'createdAt' },
  ],
  DEVICE_MODEL: [
    { label: 'Model Name', value: 'modelName' },
    { label: 'Family', value: 'modelFamily' },
    { label: 'Year', value: 'releaseYear' },
    { label: 'Status', value: 'status' },
  ],
  CUSTOMER: [
    { label: 'Newest', value: 'createdAt' },
    { label: 'Name', value: 'name' },
    { label: 'Email', value: 'email' },
  ],
  JOB_SHEET: [
    { label: 'Newest', value: 'createdAt' },
    { label: 'Received', value: 'receivedAt' },
    { label: 'Job No', value: 'jobNumber' },
    { label: 'Stage', value: 'lifecycleStatus' },
  ],
  USER: [
    { label: 'Newest', value: 'createdAt' },
    { label: 'Email', value: 'email' },
    { label: 'Role', value: 'role' },
  ],
};

export interface ToolbarPaginationState<F extends Record<string, string>> {
  query: string;
  setQuery: (value: string) => void;
  filters: F;
  setFilter: <K extends keyof F>(key: K, value: F[K]) => void;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  setSort?: (sortBy: string, sortOrder?: 'asc' | 'desc') => void;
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
  collapsibleSearch = true,
  filterVariant = 'select',
  showAuditButton = true,
  trailingAction,
  summaryLabel,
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
  collapsibleSearch?: boolean;
  filterVariant?: 'pills' | 'select';
  showAuditButton?: boolean;
  trailingAction?: ReactNode;
  summaryLabel?: string;
  onBulkUpdate: (status: ContentStatus) => Promise<void>;
}) {
  return (
    <div className="space-y-2">
      <SearchFilterBar
        query={pq.query}
        onQueryChange={(v) => { sel.clearSelection(); pq.setQuery(v); }}
        placeholder={searchPlaceholder}
        searchLabel={searchLabel}
        collapsibleSearch={collapsibleSearch}
        filters={PUBLICATION_STATUS_FILTERS}
        activeFilter={pq.filters[statusKey]}
        onFilterChange={(v) => { sel.clearSelection(); pq.setFilter(statusKey, v as F[keyof F]); }}
        filterVariant={filterVariant}
        sortOptions={pq.setSort ? ADMIN_SORT_OPTIONS[entityType] : undefined}
        activeSort={pq.sortBy}
        sortOrder={pq.sortOrder}
        onSortChange={pq.setSort ? (sb, so) => { sel.clearSelection(); pq.setSort?.(sb, so); } : undefined}
        trailingAction={trailingAction}
      />
      <BulkPublicationBar
        token={token}
        entityType={entityType}
        isSuperAdmin={isSuperAdmin}
        pageIds={pageIds}
        selectedIds={sel.selectedIds}
        allSelected={sel.isAllSelected(pageIds)}
        busy={busy}
        showAuditButton={showAuditButton}
        summaryLabel={summaryLabel}
        onTogglePage={() => sel.togglePage(pageIds)}
        onClear={sel.clearSelection}
        onBulkUpdate={onBulkUpdate}
      />
    </div>
  );
}
