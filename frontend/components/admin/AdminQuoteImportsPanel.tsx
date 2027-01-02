'use client';

import { useEffect, useState } from 'react';
import { API_ENDPOINTS, PERMISSIONS, type QuoteImportBatchResponse, type QuoteImportMode, type QuoteImportPreviewResponse } from '@servicedunia/contracts';
import { confirmQuoteImportBatch, downloadAdminAuthorizedBlob, fetchQuoteImportBatches, previewQuoteImportCsv } from '@/lib/quote-admin-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/Card';
import { FormSelect, FormTextarea } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

export function AdminQuoteImportsPanel() {
  const { token, can } = useAdminAuth();
  const canBatches = can(PERMISSIONS.QUOTE_IMPORTS_READ) || can(PERMISSIONS.QUOTE_IMPORTS_EXECUTE);
  const canImport = can(PERMISSIONS.QUOTE_IMPORTS_EXECUTE);
  const canExport = can(PERMISSIONS.QUOTE_EXPORTS_READ);
  const [mode, setMode] = useState<QuoteImportMode>('create_only');
  const [file, setFile] = useState<File | null>(null);
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<QuoteImportPreviewResponse | null>(null);
  const [batches, setBatches] = useState<QuoteImportBatchResponse[]>([]);
  const [confirmCommit, setConfirmCommit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!token || !canBatches) return;
    const c = new AbortController();
    fetchQuoteImportBatches(token, c.signal)
      .then((res) => !c.signal.aborted && setBatches(res.items || []))
      .catch(() => {});
    return () => c.abort();
  }, [token, canBatches, reloadNonce]);

  const handlePreview = async () => {
    if (!token || (!file && !csvText.trim())) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await previewQuoteImportCsv(token, file || csvText, mode);
      setPreview(res);
      setReloadNonce((n) => n + 1);
    } catch (err: unknown) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Preview failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCommit = async () => {
    if (!token || !preview) return;
    setBusy(true);
    try {
      const res = await confirmQuoteImportBatch(token, preview.batchId);
      setConfirmCommit(false); setPreview(null); setFile(null); setCsvText(''); setReloadNonce((n) => n + 1);
      setMessage({ tone: 'success', text: `Import applied ${res.appliedRows} row(s), skipped ${res.skippedRows}.` });
    } catch (err: unknown) { setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Commit failed.' }); }
    finally { setBusy(false); }
  };

  return (
    <PermissionGate anyOf={[PERMISSIONS.QUOTE_IMPORTS_READ, PERMISSIONS.QUOTE_IMPORTS_EXECUTE, PERMISSIONS.QUOTE_EXPORTS_READ]}>
    <div className="space-y-4">
      <PageHeader
        title="Quote CSV Imports & Export"
        action={(
          <div className="flex flex-wrap gap-2">
            {canImport && <Button size="sm" variant="ghost" onClick={() => token && downloadAdminAuthorizedBlob(token, API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_TEMPLATE, 'quote-import-template.csv')}>Download Template</Button>}
            {canExport && <Button size="sm" variant="outline" onClick={() => token && downloadAdminAuthorizedBlob(token, API_ENDPOINTS.ADMIN.QUOTE_EXPORTS_PRODUCTS, 'quote-products-export.csv')}>Export Catalogue CSV</Button>}
          </div>
        )}
      />
      {message && <StateBanner tone={message.tone} message={message.text} onDismiss={() => setMessage(null)} />}
      {canImport && (
      <div className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <FormSelect label="Import Mode" value={mode} onChange={(e) => setMode(e.target.value as QuoteImportMode)}>
            <option value="create_only">Create new products only</option>
            <option value="update_existing">Update existing products / variants</option>
          </FormSelect>
          <label className="text-xs font-semibold text-[var(--brand-text)]">CSV File<input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] || null)} className="mt-1 block w-full text-xs" /></label>
        </div>
        <FormTextarea label="Or paste CSV text directly" rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="row_type,sku,name,slug,mrp_paise,selling_price_paise..." />
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" loading={busy} disabled={!file && !csvText.trim()} onClick={handlePreview}>Preview &amp; Validate CSV</Button>
          {preview && preview.validRows > 0 && <Button size="sm" variant="accent" loading={busy} onClick={() => setConfirmCommit(true)}>Commit {preview.validRows} Valid Row(s)</Button>}
        </div>
      </div>
      )}
      {preview && canImport && (
        <div className="bg-white border border-[var(--brand-border)] rounded-xl p-4 space-y-2 text-xs">
          <div className="font-bold">Preview Summary: {preview.validRows} valid · {preview.invalidRows} invalid (out of {preview.totalRows})</div>
          <ul className="divide-y divide-[var(--brand-border-subtle)] max-h-64 overflow-y-auto">
            {preview.previewRows.slice(0, 50).map((raw, idx) => <li key={idx} className="py-1.5 flex items-center justify-between gap-2"><span>Row #{idx + 1}: {String((raw as { name?: string }).name || (raw as { sku?: string }).sku || 'Row')}</span></li>)}
          </ul>
          {preview.errors.length > 0 && (
            <ul className="text-[var(--brand-error)] space-y-1 pt-2 border-t border-[var(--brand-border-subtle)]">
              {preview.errors.slice(0, 20).map((err, idx) => (
                <li key={idx}>Row #{err.rowNumber} ({err.field || 'row'}): {err.reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {batches.length > 0 && (
        <ul className="divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-white text-xs">
          {batches.map((b) => (
            <li key={b.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <span><strong>{b.fileName || b.id}</strong> · {b.mode} · Applied {b.appliedRows}/{b.totalRows}</span>
              <div className="flex items-center gap-2">
                {b.invalidRows > 0 && <Button size="sm" variant="ghost" onClick={() => token && downloadAdminAuthorizedBlob(token, API_ENDPOINTS.ADMIN.QUOTE_IMPORTS_BATCH_ERRORS_EXPORT(b.id), `errors-${b.id}.csv`)}>Download Errors ({b.invalidRows})</Button>}
                <StatusBadge tone={b.status === 'completed' ? 'success' : 'info'}>{b.status}</StatusBadge>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={confirmCommit} title="Confirm CSV Import" message={`Apply ${preview?.validRows || 0} validated row(s) in "${mode}" mode?`} danger={false} loading={busy} onConfirm={handleCommit} onCancel={() => setConfirmCommit(false)} />
    </div>
    </PermissionGate>
  );
}
