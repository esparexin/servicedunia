'use client';

import { useState, type FormEvent } from 'react';
import {
  CONTENT_STATUS,
  ROLES,
  quoteSlugify,
  type ContentStatus,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import { createAdminQuoteCategory, deleteAdminQuoteCategory, updateAdminQuoteCategory, updateAdminQuoteCategoryStatus } from '@/lib/quote-admin-api';
import { Button } from '@/components/ui/Button';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { PlusIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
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
  const isSuper = userRole === ROLES.SUPER_ADMIN;
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<QuoteCategoryResponse | null>(null);

  const handleSaveRename = async (cat: QuoteCategoryResponse, nextName: string): Promise<boolean> => {
    setBusy(true);
    setError('');
    try {
      await updateAdminQuoteCategory(token, cat.id, { name: nextName });
      onChanged();
      return true;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to rename category.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    try {
      await createAdminQuoteCategory(token, {
        name: name.trim(),
        slug: quoteSlugify(name),
        parentId: parentId || null,
        status: CONTENT_STATUS.DRAFT,
      });
      setName('');
      setParentId('');
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create category.');
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (cat: QuoteCategoryResponse, next: ContentStatus) => {
    setBusy(true);
    setError('');
    try {
      await updateAdminQuoteCategoryStatus(token, cat.id, next);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Status transition failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      <form onSubmit={handleCreate} className="bg-white border border-[var(--brand-border)] rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
        <FormInput label="New Category Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. PoE Switches" />
        <FormSelect label="Parent Category" value={parentId} onChange={(e) => setParentId(e.target.value)}>
          <option value="">Top-level</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </FormSelect>
        <Button type="submit" size="sm" variant="accent" icon={<PlusIcon />} loading={busy}>Add Category</Button>
      </form>

      <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white">
        {categories.map((cat) => (
          <AdminQuoteCategoryRow
            key={cat.id}
            category={cat}
            isSuper={isSuper}
            busy={busy}
            onSaveName={handleSaveRename}
            onToggleStatus={toggleStatus}
            onDelete={setDeleteTarget}
          />
        ))}
      </ul>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Quote Category"
        message={`Delete category "${deleteTarget?.name || ''}"? Categories in use cannot be deleted.`}
        loading={busy}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setBusy(true);
          try {
            await deleteAdminQuoteCategory(token, deleteTarget.id);
            setDeleteTarget(null);
            onChanged();
          } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Delete failed.');
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
