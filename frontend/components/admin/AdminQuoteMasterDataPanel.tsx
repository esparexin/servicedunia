'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { MASTER_ATTRIBUTE_VALUE_TYPES, PERMISSIONS, quoteSlugify, type FormTemplateDto, type MasterAttributeDto, type MasterModelDto, type MasterUnitDto } from '@servicedunia/contracts';
import {
  createMasterEntity,
  deleteMasterEntity,
  duplicateFormTemplate,
  fetchFormTemplates,
  fetchMasterAttributes,
  fetchMasterModels,
  fetchMasterUnits,
  type MasterTabKind,
} from '@/lib/quote-master-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { PencilIcon, PlusIcon, TrashIcon } from '@/components/ui/Icons';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { TabsNav } from '@/components/ui/Tabs';
import { AdminQuoteMasterRowEditor } from './AdminQuoteMasterRowEditor';

export function AdminQuoteMasterDataPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.QUOTE_MASTER_DATA_READ);
  const isSuper = can(PERMISSIONS.QUOTE_MASTER_DATA_MANAGE);
  const [tab, setTab] = useState<MasterTabKind>('templates');
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [models, setModels] = useState<MasterModelDto[]>([]);
  const [templates, setTemplates] = useState<FormTemplateDto[]>([]);
  const [name, setName] = useState('');
  const [extra, setExtra] = useState('');
  const [valueType, setValueType] = useState('text');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ kind: MasterTabKind; id: string; label: string } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token || !canRead) return;
    const c = new AbortController();
    Promise.all([fetchMasterUnits(token, c.signal), fetchMasterAttributes(token, c.signal), fetchMasterModels(token, c.signal), fetchFormTemplates(token, c.signal)])
      .then(([u, a, m, t]) => { if (!c.signal.aborted) { setUnits(u); setAttributes(a); setModels(m); setTemplates(t); } })
      .catch((err: unknown) => { if (!c.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load master data.'); });
    return () => c.abort();
  }, [token, canRead, reloadNonce]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !name.trim()) return;
    setBusy(true); setError('');
    try {
      await createMasterEntity(token, tab, { name: name.trim(), slug: quoteSlugify(name), extra: extra.trim(), valueType });
      setName(''); setExtra(''); setReloadNonce((n) => n + 1);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Create failed.'); }
    finally { setBusy(false); }
  };

  const confirmDelete = async () => {
    if (!token || !deleteTarget) return;
    setBusy(true);
    try {
      await deleteMasterEntity(token, deleteTarget.kind, deleteTarget.id);
      setDeleteTarget(null); setReloadNonce((n) => n + 1);
    } catch (err: unknown) { setError(err instanceof Error ? err.message : 'Delete failed.'); }
    finally { setBusy(false); }
  };

  const listRows =
    tab === 'templates' ? templates.map((t) => ({ id: t.id, label: t.name, meta: `${t.fields.length} fields · ${t.assignedCategoryIds.length} categories` })) :
    tab === 'attributes' ? attributes.map((a) => ({ id: a.id, label: a.name, meta: `${a.slug} · ${a.valueType}` })) :
    tab === 'units' ? units.map((u) => ({ id: u.id, label: `${u.name} (${u.symbol})`, meta: u.slug })) :
    models.map((m) => ({ id: m.id, label: m.name, meta: m.modelNumber || m.slug }));

  const finishEdit = () => { setEditingId(null); setReloadNonce((n) => n + 1); };
  const editLinkCls = [
    'sd-compact inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[var(--brand-border)]',
    'bg-[var(--brand-surface-subtle)] text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]',
  ].join(' ');

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_MASTER_DATA_READ]}>
    <div className="space-y-4">
      <PageHeader title="Quote Master Data" />
      <TabsNav activeId={tab} onChange={(next) => { setTab(next); setName(''); setExtra(''); setEditingId(null); }} ariaLabel="Master data tabs" idPrefix="master-tab" tabs={[
        { id: 'templates', label: `Templates (${templates.length})` }, { id: 'attributes', label: `Attributes (${attributes.length})` },
        { id: 'units', label: `Units (${units.length})` }, { id: 'models', label: `Models (${models.length})` },
      ]} />
      {error && <StateBanner tone="error" message={error} onDismiss={() => setError('')} />}
      {isSuper && (
      <form onSubmit={handleCreate} className="bg-white border border-[var(--brand-border)] rounded-xl p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
        <FormInput label="Name" required value={name} onChange={(e) => setName(e.target.value)} />
        {tab === 'attributes' ? (
          <FormSelect label="Value Type" value={valueType} onChange={(e) => setValueType(e.target.value)}>
            {MASTER_ATTRIBUTE_VALUE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </FormSelect>
        ) : (
          <FormInput label={tab === 'units' ? 'Symbol' : tab === 'models' ? 'Model Number' : 'Description'} value={extra} onChange={(e) => setExtra(e.target.value)} />
        )}
        <Button type="submit" size="sm" variant="accent" icon={<PlusIcon />} loading={busy}>Add {tab.slice(0, -1)}</Button>
      </form>
      )}
      <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white">
        {listRows.map((row) => (
          <li key={row.id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
            {editingId === row.id && token ? (
              <AdminQuoteMasterRowEditor kind={tab} id={row.id} token={token} units={units} attributes={attributes} models={models} onSaved={finishEdit} onCancel={() => setEditingId(null)} onError={setError} />
            ) : (
              <>
                <div className="min-w-0"><div className="font-bold truncate">{row.label}</div><div className="text-[var(--brand-muted)] truncate">{row.meta}</div></div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {isSuper && (tab === 'templates' ? (
                    <>
                      <Link href={`/admin/quote-master-data/templates/${row.id}`} aria-label={`Edit ${row.label}`} className={editLinkCls}><PencilIcon className="w-4 h-4 shrink-0" /></Link>
                      <Button
                        size="sm" variant="ghost" disabled={busy}
                        onClick={() => token && duplicateFormTemplate(token, row.id, { name: `${row.label} Copy`, slug: quoteSlugify(`${row.label}-copy-${Date.now().toString(36)}`) })
                          .then(() => setReloadNonce((n) => n + 1)).catch((err: unknown) => setError(err instanceof Error ? err.message : 'Duplicate failed.'))}
                      >
                        Duplicate
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" variant="secondary" iconOnly icon={<PencilIcon />} aria-label={`Edit ${row.label}`} disabled={busy} onClick={() => setEditingId(row.id)} />
                  ))}
                  {isSuper && <Button size="sm" variant="danger" iconOnly icon={<TrashIcon />} aria-label={`Delete ${row.label}`} disabled={busy} onClick={() => setDeleteTarget({ kind: tab, id: row.id, label: row.label })} />}
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <ConfirmDialog open={Boolean(deleteTarget)} title="Confirm Deletion" message={`Delete "${deleteTarget?.label || ''}"?`} loading={busy} onConfirm={confirmDelete} onCancel={() => setDeleteTarget(null)} />
    </div>
    </PermissionGate>
  );
}
