import { useEffect, useMemo, useState } from 'react';
import {
  CONTENT_STATUS,
  type CategoryAttributeDto,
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
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { CategoryFormPayload } from '@/components/admin/AdminQuoteCategoryForm';

/** State and mutation orchestrator for the hierarchical Admin Quote Category manager. */
export function useQuoteCategoryManager(
  token: string,
  categories: QuoteCategoryResponse[],
  onChanged: () => void,
) {
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<QuoteCategoryResponse | null>(null);
  const [parentForCreate, setParentForCreate] = useState('');
  const [editAttrs, setEditAttrs] = useState<CategoryAttributeDto[]>([]);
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
  const editAttrIds = useMemo(() => editAttrs.map((a) => a.attributeId), [editAttrs]);
  const nodes = useMemo(() => buildCategoryTreeNodes(categories, expandedIds, debouncedSearch), [categories, expandedIds, debouncedSearch]);

  const runMutation = async (work: () => Promise<void>, fallbackMsg: string) => {
    setBusy(true);
    setError('');
    try {
      await work();
      onChanged();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : fallbackMsg);
    } finally {
      setBusy(false);
    }
  };

  const openCreate = (parentId = '') => {
    setEditing(null);
    setParentForCreate(parentId);
    setEditAttrs([]);
    setFormOpen(true);
  };

  const openEdit = async (cat: QuoteCategoryResponse) => {
    setError('');
    setEditAttrs(await fetchCategoryAttributes(token, cat.id).catch(() => []));
    setEditing(cat);
    setParentForCreate('');
    setFormOpen(true);
  };

  const handleSave = (payload: CategoryFormPayload) =>
    runMutation(async () => {
      const { attributeIds, ...catBody } = payload;
      const saved = editing
        ? await updateAdminQuoteCategory(token, editing.id, catBody)
        : await createAdminQuoteCategory(token, { ...catBody, status: CONTENT_STATUS.DRAFT });
      const prevIds = editAttrs.map((a) => a.attributeId);
      const attrsChanged =
        attributeIds.length !== prevIds.length || attributeIds.some((id, idx) => id !== prevIds[idx]);
      if (attrsChanged) {
        const prevMap = new Map(editAttrs.map((a) => [a.attributeId, a.isRequired]));
        await assignCategoryAttributes(
          token,
          saved.id,
          attributeIds.map((attributeId, sortOrder) => ({
            attributeId,
            isRequired: prevMap.get(attributeId) ?? false,
            sortOrder,
          })),
        );
      }
      if (saved.parentId) {
        setCollapsedIds((prev) => { const next = new Set(prev); next.delete(saved.parentId!); return next; });
      }
      setFormOpen(false);
      setEditing(null);
    }, 'Unable to save category.');

  const toggleStatus = (cat: QuoteCategoryResponse, next: ContentStatus) =>
    runMutation(() => updateAdminQuoteCategoryStatus(token, cat.id, next).then(() => undefined), 'Status transition failed.');

  const confirmDelete = () =>
    deleteTarget
      ? runMutation(async () => {
          await deleteAdminQuoteCategory(token, deleteTarget.id);
          setDeleteTarget(null);
        }, 'Delete failed.')
      : Promise.resolve();

  const toggleExpand = (id: string) =>
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return {
    search, setSearch, expandedIds, expandAll: () => setCollapsedIds(new Set()),
    collapseAll: () => setCollapsedIds(new Set(categories.map((c) => c.id))),
    formOpen, setFormOpen, editing, setEditing, parentForCreate, editAttrIds, attributes,
    busy, error, setError, deleteTarget, setDeleteTarget, nodes,
    openCreate, openEdit, handleSave, toggleStatus, confirmDelete, toggleExpand,
  };
}
