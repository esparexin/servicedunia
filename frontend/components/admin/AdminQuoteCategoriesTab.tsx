'use client';

import { PERMISSIONS, ROLES, type QuoteCategoryResponse } from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useQuoteCategoryManager } from '@/hooks/useQuoteCategoryManager';
import { Button } from '@/components/ui/Button';
import { PlusIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { AdminQuoteCategoryForm } from './AdminQuoteCategoryForm';
import { AdminQuoteCategoryRow } from './AdminQuoteCategoryRow';

export function AdminQuoteCategoriesTab({
  token,
  userRole,
  categories,
  onChanged,
}: {
  token: string;
  userRole?: string;
  categories: QuoteCategoryResponse[];
  onChanged: () => void;
}) {
  const { can } = useAdminAuth();
  const canWrite = can(PERMISSIONS.QUOTE_CATEGORIES_WRITE);
  const isSuper = can(PERMISSIONS.QUOTE_CATEGORIES_PUBLISH) || userRole === ROLES.SUPER_ADMIN;
  const mgr = useQuoteCategoryManager(token, categories, onChanged);

  return (
    <div className="space-y-4">
      {mgr.error && <StateBanner tone="error" message={mgr.error} onDismiss={() => mgr.setError('')} />}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex-1 min-w-[240px]">
          <SearchFilterBar query={mgr.search} onQueryChange={mgr.setSearch} searchLabel="Filter category tree" placeholder="Search categories or slugs..." />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] p-0.5">
            <Button size="sm" variant="ghost" className="border-0 bg-transparent" onClick={mgr.expandAll}>Expand</Button>
            <span className="h-4 w-px bg-[var(--brand-border)]" aria-hidden="true" />
            <Button size="sm" variant="ghost" className="border-0 bg-transparent" onClick={mgr.collapseAll}>Collapse</Button>
          </div>
          {canWrite && <Button size="sm" variant="accent" icon={<PlusIcon />} onClick={() => mgr.openCreate('')}>New Root Category</Button>}
        </div>
      </div>

      {mgr.formOpen && canWrite && (
        <AdminQuoteCategoryForm
          key={`${mgr.editing?.id || 'new'}-${mgr.parentForCreate}`}
          token={token} editing={mgr.editing} initialParentId={mgr.parentForCreate} initialAttributeIds={mgr.editAttrIds}
          categories={categories} attributes={mgr.attributes} busy={mgr.busy}
          onSave={mgr.handleSave} onCancel={() => { mgr.setFormOpen(false); mgr.setEditing(null); }} onError={mgr.setError}
        />
      )}

      {mgr.nodes.length === 0 ? (
        <StateBanner tone="empty" message="No matching quote categories found." />
      ) : (
        <ul className="divide-y divide-[var(--brand-border-subtle)] border border-[var(--brand-border)] rounded-[var(--radius-card)] bg-[var(--brand-surface)] shadow-[var(--shadow-card)] overflow-hidden">
          {mgr.nodes.map((node) => (
            <AdminQuoteCategoryRow
              key={node.category.id} node={node} expanded={mgr.expandedIds.has(node.category.id)}
              canWrite={canWrite} isSuper={isSuper} busy={mgr.busy}
              onToggleExpand={() => mgr.toggleExpand(node.category.id)} onAddChild={(pid) => mgr.openCreate(pid)}
              onEdit={mgr.openEdit} onToggleStatus={mgr.toggleStatus} onDelete={mgr.setDeleteTarget}
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(mgr.deleteTarget)} title="Delete Quote Category"
        message={`Delete category "${mgr.deleteTarget?.name || ''}"? Categories with products, children, templates, or models cannot be deleted.`}
        loading={mgr.busy} onConfirm={mgr.confirmDelete} onCancel={() => mgr.setDeleteTarget(null)}
      />
    </div>
  );
}
