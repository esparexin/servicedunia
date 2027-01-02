import { useEffect, useMemo, useState } from 'react';
import {
  CONTENT_STATUS,
  type ContentStatus,
  type MasterAttributeDto,
  type QuoteCategoryResponse,
} from '@servicedunia/contracts';
import {
  createAdminQuoteCategory,
  deleteAdminQuoteCategory,
  updateAdminQuoteCategory,
  updateAdminQuoteCategoryStatus,
} from '@/lib/quote-admin-api';
import { buildCategoryTreeNodes } from '@/lib/quote-category-tree';
import { assignCategoryAttributes, fetchCategoryAttributes, fetchMasterAttributes } from '@/lib/quote-master-api';
import type { CategoryFormPayload } from '@/components/admin/AdminQuoteCategoryForm';

/** State and mutation orchestrator for the hierarchical Admin Quote Category manager. */
export function useQuoteCategoryManager(
  token: string,
  categories: QuoteCategoryResponse[],
  onChanged: () => void,
) {
  const [search, setSearch] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<QuoteCategoryResponse | null>(null);
  const [parentForCreate, setParentForCreate] = useState('');
  const [editAttrIds, setEditAttrIds] = useState<string[]>([]);
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<QuoteCategoryResponse | null>(null);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    fetchMasterAttributes(token, c.signal).then((list) => { if (!c.signal.aborted) setAttributes(list); }).catch(() => {});
    return () => c.abort();
  }, [token]);

  const expandedIds = useMemo(
    () => new Set(categories.map((c) => c.id).filter((id) => !collapsedIds.has(id))),
    [categories, collapsedIds],
  );

  const nodes = useMemo(() => buildCategoryTreeNodes(categories, expandedIds, search), [categories, expandedIds, search]);

  const openCreate = (parentId = '') => {
    setEditing(null);
    setParentForCreate(parentId);
    setEditAttrIds([]);
    setFormOpen(true);
  };

  const openEdit = async (cat: QuoteCategoryResponse) => {
    setError('');
    try {
      const assigned = await fetchCategoryAttributes(token, cat.id);
      setEditAttrIds(assigned.map((a) => a.attributeId));
    } catch {
      setEditAttrIds([]);
    }
    setEditing(cat);
    setParentForCreate('');
    setFormOpen(true);
  };

  const handleSave = async (payload: CategoryFormPayload) => {
    setBusy(true);
    setError('');
    try {
      const { attributeIds, ...catBody } = payload;
      const saved = editing
        ? await updateAdminQuoteCategory(token, editing.id, catBody)
        : await createAdminQuoteCategory(token, { ...catBody, status: CONTENT_STATUS.DRAFT });
      await assignCategoryAttributes(
        token,
        saved.id,
        attributeIds.map((attributeId, sortOrder) => ({ attributeId, isRequired: false, sortOrder })),
      );
      if (saved.parentId) {
        setCollapsedIds((prev) => {
          const next = new Set(prev);
          next.delete(saved.parentId!);
          return next;
        });
      }
      setFormOpen(false);
      setEditing(null);
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to save category.');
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

  const confirmDelete = async () => {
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
  };

  const toggleExpand = (id: string) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const expandAll = () => setCollapsedIds(new Set());
  const collapseAll = () => setCollapsedIds(new Set(categories.map((c) => c.id)));

  return {
    search, setSearch, expandedIds, expandAll, collapseAll, formOpen, setFormOpen, editing, setEditing,
    parentForCreate, editAttrIds, attributes, busy, error, setError, deleteTarget, setDeleteTarget,
    nodes, openCreate, openEdit, handleSave, toggleStatus, confirmDelete, toggleExpand,
  };
}
