'use client';

import { useState } from 'react';
import {
  API_ENDPOINTS, PERMISSIONS, PUBLICATION_ENTITY_TYPES, publishStoreSchema, storefrontPanels, storefrontTemplates,
  type ContentStatus, type StoreRecord, type StoreTemplate,
} from '@servicedunia/contracts';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { adminCall } from '@/lib/quote-admin-api';
import { Button } from '@/components/ui/Button';
import { FormInput } from '@/components/ui/FormField';
import { StateBanner } from '@/components/ui/StateBanner';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PublicationAuditModal } from '../PublicationAuditModal';
import { StoreEditor } from './StoreEditor';
import { TemplateLibrary } from './TemplateLibrary';

const endpoint = API_ENDPOINTS.ADMIN.STOREFRONT;
export function StoreManager({ panel }: { panel: keyof typeof storefrontPanels }) {
  const { token, can } = useAdminAuth();
  const [editor, setEditor] = useState<StoreTemplate | StoreRecord>();
  const [library, setLibrary] = useState(panel === 'templates');
  const [history, setHistory] = useState(false);
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query).trim().toLowerCase();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [action, setAction] = useState<{ row: StoreRecord; status: ContentStatus; label: string }>();
  const rows = useAsyncResource(signal => adminCall<StoreRecord[]>('GET', endpoint, token!, undefined, signal), [], [token], !!token && !library);
  const write = can(PERMISSIONS.STOREFRONT_WRITE);
  const publish = can(PERMISSIONS.STOREFRONT_PUBLISH);
  const all = panel === 'templates' || panel === 'layouts';
  if (!token) return null;
  if (editor) return (
    <StoreEditor initial={editor} token={token} close={saved => {
      setEditor(undefined);
      setError('');
      setMessage(saved ? 'Draft saved. Public content is unchanged.' : '');
      if (saved) {
        if (library) setLibrary(false);
        else rows.reload();
      }
    }} />
  );
  const filtered = rows.data.filter(({ draft }) => {
    const [name, group] = storefrontTemplates[draft.template];
    return (all || group === panel) && [name, draft.page, ...draft.tiles.map(tile => tile.heading)].join(' ').toLowerCase().includes(search);
  });
  async function transition() {
    if (!action || !token) return;
    const { row, status } = action;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await adminCall<StoreRecord>('PATCH', endpoint, token, { id: row.id, version: row.version, status });
      setMessage('Section status updated.');
      rows.reload();
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update publication'); }
    finally { setBusy(false); setAction(undefined); }
  }
  return (
    <div className="space-y-5 text-[var(--brand-text)]">
      <header className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <p className="text-xs font-semibold uppercase tracking-widest text-[var(--brand-primary)]">Storefront</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{library ? storefrontPanels.templates : panel === 'templates' ? storefrontPanels.layouts : storefrontPanels[panel]}</h1>
        </div>
        {publish && <Button variant="outline" onClick={() => setHistory(true)}>Publication history</Button>}
        {write && <Button onClick={() => { setQuery(''); setMessage(''); setLibrary(!library); }}>{library ? 'View sections' : 'Choose template'}</Button>}
      </header>
      {message && <StateBanner tone="success" message={message} onDismiss={() => setMessage('')} />}
      {error && <StateBanner tone="error" message={error} onRetry={rows.reload} />}
      {library ? <TemplateLibrary group={all ? undefined : panel} choose={setEditor} /> : (
        <>
          <FormInput label="Search sections" type="search" value={query} onChange={e => setQuery(e.target.value)} />
          {rows.loading ? <StateBanner tone="loading" message="Loading sections…" /> :
            rows.error ? <StateBanner tone="error" message={rows.error} onRetry={rows.reload} /> :
            !filtered.length ? <StateBanner tone="empty" message={search ? 'No matches' : 'No sections yet. Choose a template to get started.'} /> :
            filtered.map(row => {
              const { draft, status } = row;
              const ready = publishStoreSchema.safeParse(draft);
              const live = status === 'PUBLISHED';
              return (
                <article key={row.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--brand-border)] bg-white p-4">
                  <div className="mr-auto min-w-0 space-y-1">
                    <p className="text-xs font-semibold capitalize text-[var(--brand-primary)]">{draft.page} · {draft.order} · {storefrontTemplates[draft.template][0]}</p>
                    <h2 className="break-words text-lg font-semibold">{draft.tiles[0].heading || 'Untitled section'}</h2>
                    <p className="text-xs text-[var(--brand-muted)]">{status}{live && row.pending && ' · Draft changes'}{!draft.visible && ' · Hidden'}</p>
                    {!ready.success && <p className="text-xs text-[var(--brand-error)]">{ready.error.issues[0].message}</p>}
                  </div>
                  {write && <Button variant="outline" onClick={() => setEditor(row)}>Edit draft</Button>}
                  {publish && row.pending && <Button disabled={!ready.success} onClick={() => setAction({ row, label: 'Publish', status: 'PUBLISHED' })}>Publish</Button>}
                  {publish && live && <Button variant="ghost" onClick={() => setAction({ row, label: 'Unpublish', status: 'DRAFT' })}>Unpublish</Button>}
                  {publish && status !== 'ARCHIVED' && <Button variant="ghost" onClick={() => setAction({ row, label: 'Archive', status: 'ARCHIVED' })}>Archive</Button>}
                </article>
              );
            })}
        </>
      )}
      {history && <PublicationAuditModal open token={token} entityType={PUBLICATION_ENTITY_TYPES.STOREFRONT} onClose={() => setHistory(false)} />}
      <ConfirmDialog open={!!action} title={action?.label + ' section?'} confirmLabel={action?.label} loading={busy}
        message={action?.row.draft.tiles[0].heading || 'This changes publication status.'} danger={action?.status !== 'PUBLISHED'}
        onCancel={() => setAction(undefined)} onConfirm={transition} />
    </div>
  );
}
