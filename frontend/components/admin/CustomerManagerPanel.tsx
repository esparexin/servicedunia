'use client';

import { useState, type FormEvent } from 'react';
import { createCustomerSchema, PERMISSIONS, updateCustomerSchema, type CustomerDto } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminCreateCustomer, adminSearchCustomers, adminUpdateCustomer } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { Button } from '@/components/ui/Button';
import { PageHeader, SectionCard } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { StateBanner } from '@/components/ui/StateBanner';

const EMPTY_FORM = { name: '', phone: '', email: '', emailConfirmedWithCustomer: false, reason: '' };

export function CustomerManagerPanel() {
  const { token, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.DESK_CUSTOMERS_READ);
  const canWrite = can(PERMISSIONS.DESK_CUSTOMERS_WRITE);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: {} });
  const isDirty = showForm && Boolean(form.name || form.phone || form.email || form.reason);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const { data, loading, initialLoading, error, reload } = useAsyncResource(
    (signal) => adminSearchCustomers(token || '', { q: pq.debouncedQuery, page: pq.page, limit: pq.limit, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((res) => res.data),
    { items: [] as CustomerDto[], pagination: EMPTY_PAGINATION },
    [token, pq.debouncedQuery, pq.page, pq.limit, pq.sortBy, pq.sortOrder],
    Boolean(token) && canRead,
  );
  const customers = data.items;

  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); setShowForm(false); clearNotice(); };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const msg = `Customer ${editId ? 'updated (active Job Sheet links refreshed/revoked on contact change)' : 'registered'} successfully.`;
    const saved = editId
      ? await runValidatedMutation(
          updateCustomerSchema,
          { name: form.name, phone: form.phone, email: form.email, ...(form.emailConfirmedWithCustomer ? { emailConfirmedWithCustomer: true } : {}), ...(form.reason.trim() ? { reason: form.reason.trim() } : {}) },
          (valid) => adminUpdateCustomer(token, editId, valid),
          msg,
        )
      : await runValidatedMutation(
          createCustomerSchema,
          { name: form.name, phone: form.phone, email: form.email, emailConfirmedWithCustomer: form.emailConfirmedWithCustomer },
          (valid) => adminCreateCustomer(token, valid),
          msg,
        );
    if (saved) { resetForm(); reload(); }
  };

  const columns: Array<TableColumn<CustomerDto>> = [
    {
      key: 'name', header: 'Customer',
      render: (c) => (
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-bold text-[var(--brand-primary)] truncate">{c.name}</span>
          {(c.contactRevision || 1) > 1 && <span className="text-[11px] font-semibold text-[var(--brand-muted)]">v{c.contactRevision}</span>}
        </div>
      ),
    },
    {
      key: 'contact', header: 'Contact',
      render: (c) => (
        <div className="text-xs sm:text-sm leading-snug min-w-0">
          <p className="font-medium text-[var(--brand-text)]">{c.phone}</p>
          <p className="text-xs text-[var(--brand-muted)] truncate">{c.email}</p>
        </div>
      ),
    },
    {
      key: 'actions', header: 'Action', align: 'right',
      render: (c) => canWrite ? (
        <Button variant="outline" size="sm" onClick={() => { setEditId(c._id); setForm({ name: c.name, phone: c.phone, email: c.email, emailConfirmedWithCustomer: false, reason: '' }); setShowForm(true); }}>Edit</Button>
      ) : null,
    },
  ];

  return (
    <PermissionGate anyOf={[PERMISSIONS.DESK_CUSTOMERS_READ]}>
    <div className="space-y-3">
      <PageHeader
        title={showForm ? (editId ? 'Edit Customer' : 'Register Customer') : 'Customers'}
        action={canWrite ? (showForm
          ? <Button size="sm" variant="ghost" onClick={() => guardAction(resetForm)}>Back</Button>
          : <Button size="sm" variant="accent" onClick={() => setShowForm(true)}>+ New Customer</Button>) : undefined}
      />

      {error && <StateBanner tone="error" message={error} action={<Button size="sm" variant="ghost" onClick={reload}>Retry</Button>} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {showForm && canWrite ? (
        <SectionCard>
          <form id="desk-customer-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            {editId && <div className="col-span-full"><StateBanner tone="warning" message="Updating mobile or email revokes active Job Sheet links and pending approvals." /></div>}
            <FormInput label="Full Name" required placeholder="e.g. Balaji" error={fieldErrors.name} value={form.name} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'name')} onChange={(e) => { clearFieldError('name'); setForm((f) => ({ ...f, name: e.target.value })); }} />
            <FormInput label="Mobile Number" type="tel" inputMode="tel" autoComplete="tel" required placeholder="10-digit mobile (+91 / 0)" error={fieldErrors.phone} value={form.phone} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'phone')} onChange={(e) => { clearFieldError('phone'); setForm((f) => ({ ...f, phone: e.target.value })); }} />
            <FormInput label="Email Address" type="email" autoComplete="email" required placeholder="customer@example.com" error={fieldErrors.email} value={form.email} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'email')} onChange={(e) => { clearFieldError('email'); setForm((f) => ({ ...f, email: e.target.value })); }} />
            {editId && (
              <FormInput label="Update Reason" error={fieldErrors.reason} placeholder="e.g. Customer requested email correction" value={form.reason} onChange={(e) => { clearFieldError('reason'); setForm((f) => ({ ...f, reason: e.target.value })); }} />
            )}
            <label className="sd-compact col-span-full flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--brand-text)] cursor-pointer">
              <input type="checkbox" required checked={form.emailConfirmedWithCustomer} className="w-4 h-4 accent-[var(--brand-primary)] rounded shrink-0"
                onChange={(e) => { clearFieldError('emailConfirmedWithCustomer'); setForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked })); }} />
              <span>Confirmed email address directly with the customer</span>
            </label>
            {fieldErrors.emailConfirmedWithCustomer && <p role="alert" className="col-span-full text-xs font-semibold text-red-700">{fieldErrors.emailConfirmedWithCustomer}</p>}
            <div className="col-span-full pt-1">
              <Button type="submit" variant="primary" className="w-full sm:w-auto" loading={busy}>{editId ? 'Save Changes' : 'Create Customer'}</Button>
            </div>
          </form>
        </SectionCard>
      ) : (
        <>
          <SearchFilterBar
            query={pq.query} onQueryChange={pq.setQuery} placeholder="Search customers by name, mobile, or email..."
            searchLabel="Search customers" sortOptions={ADMIN_SORT_OPTIONS.CUSTOMER} activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort}
          />
          {initialLoading ? <StateBanner tone="loading" message="Searching customers..." /> : (
            <DataTable
              caption="Customer directory" columns={columns} rows={customers} rowKey={(c) => c._id}
              loading={loading}
              emptyMessage={pq.query ? 'No matching customers found.' : 'No customers registered yet.'}
              emptyAction={pq.query ? <Button variant="secondary" size="sm" onClick={pq.resetAll}>Clear Search</Button> : null}
              pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'customers' }}
            />
          )}
        </>
      )}

      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Changes" message="You have unsaved customer edits in memory. Discard them?" confirmLabel="Discard" danger loading={false} onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
    </PermissionGate>
  );
}
