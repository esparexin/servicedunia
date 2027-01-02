'use client';

import { useEffect, useState } from 'react';
import {
  CONTENT_STATUS, PERMISSIONS,
  type ContentStatus, type MasterAttributeDto, type QuoteCategoryResponse,
  type QuoteCompatibilityRuleCreate, type QuoteCompatibilityRuleDto,
} from '@servicedunia/contracts';
import { fetchAllAdminQuoteCategories } from '@/lib/quote-admin-api';
import { fetchMasterAttributes } from '@/lib/quote-master-api';
import {
  createAdminQuoteRule, deleteAdminQuoteRule, fetchAdminQuoteRules,
  updateAdminQuoteRule, updateAdminQuoteRuleStatus,
} from '@/lib/quote-rules-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { CheckCircleIcon, DocumentIcon, PencilIcon, PlusIcon, StatusIcon, TrashIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { AdminQuoteRuleForm } from './AdminQuoteRuleForm';
import { PUBLICATION_STATUS_FILTERS } from './BulkPublicationBar';

export function AdminQuoteRulesPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_RULES_READ);
  const canWrite = can(PERMISSIONS.QUOTE_RULES_WRITE);
  const isSuper = can(PERMISSIONS.QUOTE_RULES_PUBLISH);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search);
  const [statusFilter, setStatusFilter] = useState('');
  const [rules, setRules] = useState<QuoteCompatibilityRuleDto[]>([]);
  const [categories, setCategories] = useState<QuoteCategoryResponse[]>([]);
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<QuoteCompatibilityRuleDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuoteCompatibilityRuleDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token || !canRead) return;
    const c = new AbortController();
    Promise.all([
      fetchAdminQuoteRules(token, { limit: 100, q: debouncedSearch || undefined, status: statusFilter || undefined }, c.signal),
      fetchAllAdminQuoteCategories(token, undefined, c.signal),
      fetchMasterAttributes(token, c.signal),
    ])
      .then(([rulesRes, cats, attrs]) => {
        if (c.signal.aborted) return;
        setRules(rulesRes.items || []);
        setCategories(cats || []);
        setAttributes(attrs || []);
        setError('');
      })
      .catch((err: unknown) => { if (!c.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load Smart Quote rules.'); });
    return () => c.abort();
  }, [token, canRead, debouncedSearch, statusFilter, reloadNonce]);

  const handleSave = async (payload: QuoteCompatibilityRuleCreate) => {
    if (!token) return;
    setBusy(true);
    setError('');
    try {
      if (editing) await updateAdminQuoteRule(token, editing.id, payload);
      else await createAdminQuoteRule(token, { ...payload, status: CONTENT_STATUS.DRAFT });
      setFormOpen(false); setEditing(null); setReloadNonce((n) => n + 1);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unable to save rule.'); }
    finally { setBusy(false); }
  };

  const handleStatus = async (rule: QuoteCompatibilityRuleDto, next: ContentStatus) => {
    if (!token) return;
    setBusy(true);
    try { await updateAdminQuoteRuleStatus(token, rule.id, next); setReloadNonce((n) => n + 1); }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Status update failed.'); }
    finally { setBusy(false); }
  };

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_RULES_READ]}>
    <div className="space-y-4">
      <PageHeader
        title="Smart Quote Rules"
        subtitle="Configure declarative compatibility checks and accessory recommendations without code edits."
        action={canWrite ? <Button size="sm" variant="accent" icon={<PlusIcon />} onClick={() => { setEditing(null); setFormOpen(true); }}>New Rule</Button> : undefined}
      />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      <SearchFilterBar
        query={search}
        onQueryChange={setSearch}
        searchLabel="Search compatibility rules"
        placeholder="Search rule names or slugs..."
        filterVariant="select"
        filters={PUBLICATION_STATUS_FILTERS}
        activeFilter={statusFilter || 'all'}
        onFilterChange={(v) => setStatusFilter(v === 'all' ? '' : v)}
      />

      {formOpen && canWrite && (
        <AdminQuoteRuleForm key={editing?.id || 'new'} editing={editing} categories={categories} attributes={attributes} busy={busy} onSave={handleSave} onCancel={() => { setFormOpen(false); setEditing(null); }} />
      )}

      {rules.length === 0 ? (
        <StateBanner tone="empty" message="No configured Smart Quote rules found. Create a rule or run the authorized seed script." />
      ) : (
        <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white">
          {rules.map((rule) => (
            <li key={rule.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-[var(--brand-text)]">{rule.name}</span>
                  <StatusBadge tone={rule.status === CONTENT_STATUS.PUBLISHED ? 'success' : 'neutral'} icon={<StatusIcon status={rule.status} />}>{rule.status}</StatusBadge>
                  <StatusBadge tone={rule.requirement === 'warning' ? 'warning' : 'info'}>{rule.requirement}</StatusBadge>
                  <span className="text-[var(--brand-muted)]">target: {rule.targetCategorySlug} · ratio {rule.quantityRatio}x · priority {rule.priority}</span>
                </div>
                <p className="text-[11px] text-[var(--brand-muted)]">{rule.customerTitle} — {rule.customerMessage}</p>
              </div>
              <div className="flex items-center gap-1.5">
                {canWrite && (isSuper || rule.status === CONTENT_STATUS.DRAFT) && <Button size="sm" variant="secondary" iconOnly icon={<PencilIcon />} aria-label={`Edit ${rule.name}`} onClick={() => { setEditing(rule); setFormOpen(true); }} />}
                {isSuper && (rule.status !== CONTENT_STATUS.PUBLISHED
                  ? <Button size="sm" variant="success" iconOnly icon={<CheckCircleIcon />} aria-label={`Publish ${rule.name}`} disabled={busy} onClick={() => handleStatus(rule, CONTENT_STATUS.PUBLISHED)} />
                  : <Button size="sm" variant="ghost" iconOnly icon={<DocumentIcon />} aria-label={`Draft ${rule.name}`} disabled={busy} onClick={() => handleStatus(rule, CONTENT_STATUS.DRAFT)} />)}
                {isSuper && <Button size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Delete ${rule.name}`} disabled={busy} onClick={() => setDeleteTarget(rule)} />}
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)} title="Delete Compatibility Rule" message={`Delete rule "${deleteTarget?.name || ''}"?`} loading={busy}
        onConfirm={async () => { if (!token || !deleteTarget) return; await deleteAdminQuoteRule(token, deleteTarget.id); setDeleteTarget(null); setReloadNonce((n) => n + 1); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
    </PermissionGate>
  );
}
