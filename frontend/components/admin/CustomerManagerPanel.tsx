'use client';

import { useState, type FormEvent } from 'react';
import { createCustomerSchema, updateCustomerSchema, type CustomerDto } from '@servicedunia/contracts';
import { EMPTY_PAGINATION } from '@/lib/api';
import { adminCreateCustomer, adminSearchCustomers, adminUpdateCustomer } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { useUnsavedChangesGuard } from '@/hooks/useUnsavedChangesGuard';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormInput } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { StickyActionBar } from '@/components/desk/StickyActionBar';

const EMPTY_FORM = { name: '', phone: '', email: '', emailConfirmedWithCustomer: false, reason: '' };

export function CustomerManagerPanel() {
  const { token } = useAdminAuth();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, validateField, runValidatedMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: {} });
  const isDirty = showForm && Boolean(form.name || form.phone || form.email || form.reason);
  const { confirmOpen, guardAction, confirmDiscard, cancelDiscard } = useUnsavedChangesGuard(isDirty);

  const { data, loading, error, reload } = useAsyncResource(
    () => adminSearchCustomers(token || '', { q: pq.debouncedQuery, page: pq.page, limit: pq.limit, sortBy: pq.sortBy, sortOrder: pq.sortOrder }).then((res) => res.data),
    { items: [] as CustomerDto[], pagination: EMPTY_PAGINATION },
    [token, pq.debouncedQuery, pq.page, pq.limit, pq.sortBy, pq.sortOrder],
    Boolean(token),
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
    { key: 'name', header: 'Customer', render: (c) => <p className="font-bold text-[var(--brand-primary)]">{c.name}</p> },
    { key: 'phone', header: 'Mobile', render: (c) => <span className="text-slate-700 font-medium">{c.phone}</span> },
    { key: 'email', header: 'Email', render: (c) => <span className="text-slate-700 text-xs sm:text-sm">{c.email}</span> },
    { key: 'rev', header: 'Revision', render: (c) => <StatusBadge tone="info">v{c.contactRevision || 1}</StatusBadge> },
    {
      key: 'actions', header: 'Actions', align: 'right',
      render: (c) => (
        <Button variant="secondary" size="sm" onClick={() => {
          setEditId(c._id);
          setForm({ name: c.name, phone: c.phone, email: c.email, emailConfirmedWithCustomer: false, reason: '' });
          setShowForm(true);
        }}>Edit Contact</Button>
      ),
    },
  ];

  const emptyAction = pq.query ? (
    <Button variant="secondary" size="sm" onClick={() => pq.setQuery('')}>Clear Search</Button>
  ) : (
    <Button variant="accent" size="sm" onClick={() => setShowForm(true)}>+ Register Customer</Button>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--brand-primary)]">Customers</h1>
          <p className="text-[var(--brand-muted)] text-sm">Search existing customers before registering a new record.</p>
        </div>
        <div className="hidden md:block shrink-0">
          {showForm
            ? <Button variant="ghost" onClick={() => guardAction(resetForm)}>Back to Customers</Button>
            : <Button variant="accent" onClick={() => setShowForm(true)}>+ New Customer</Button>}
        </div>
      </div>

      {error && <StateBanner tone="error" message={error} action={<Button size="sm" variant="ghost" onClick={reload}>Retry</Button>} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {showForm ? (
        <SectionCard>
          <form id="desk-customer-form" onSubmit={handleSubmit} noValidate className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <h2 className="col-span-full text-lg font-bold text-[var(--brand-primary)]">{editId ? 'Update Customer Contact' : 'Register Customer'}</h2>
            {editId && <div className="col-span-full"><StateBanner tone="warning" message="Changing mobile or email automatically revokes active Job Sheet access links and supersedes pending approval requests." /></div>}
            <FormInput label="Full Name" required placeholder="e.g. Balaji" error={fieldErrors.name} value={form.name} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'name')} onChange={(e) => { clearFieldError('name'); setForm((f) => ({ ...f, name: e.target.value })); }} />
            <FormInput label="Mobile Number" type="tel" inputMode="tel" autoComplete="tel" required placeholder="10-digit mobile (+91 / 0)" error={fieldErrors.phone} value={form.phone} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'phone')} onChange={(e) => { clearFieldError('phone'); setForm((f) => ({ ...f, phone: e.target.value })); }} />
            <FormInput label="Email Address" type="email" autoComplete="email" required placeholder="customer@example.com" error={fieldErrors.email} value={form.email} onBlur={() => validateField(editId ? updateCustomerSchema : createCustomerSchema, form, 'email')} onChange={(e) => { clearFieldError('email'); setForm((f) => ({ ...f, email: e.target.value })); }} />
            {editId && <FormInput label="Update Reason" error={fieldErrors.reason} placeholder="e.g. Customer requested email correction" value={form.reason} onChange={(e) => { clearFieldError('reason'); setForm((f) => ({ ...f, reason: e.target.value })); }} />}
            <label className="col-span-full flex items-center gap-2 text-sm font-semibold text-slate-800 bg-[var(--brand-primary-light)] p-3 rounded-xl border border-[var(--brand-info-border)] cursor-pointer">
              <input type="checkbox" required checked={form.emailConfirmedWithCustomer} onChange={(e) => { clearFieldError('emailConfirmedWithCustomer'); setForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked })); }} className="w-4 h-4 rounded" />
              <span>Confirmed email address directly with the customer</span>
            </label>
            {fieldErrors.emailConfirmedWithCustomer && <p role="alert" className="col-span-full text-xs font-semibold text-red-700">{fieldErrors.emailConfirmedWithCustomer}</p>}
            <div className="col-span-full flex flex-wrap items-center gap-2.5 pt-1">
              <Button type="submit" variant="primary" loading={busy}>{editId ? 'Save Changes' : 'Create Customer'}</Button>
              <Button variant="ghost" onClick={() => guardAction(resetForm)}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      ) : (
        <>
          <SearchFilterBar
            query={pq.query} onQueryChange={pq.setQuery} placeholder="Search customers by name, mobile, or email..."
            searchLabel="Search customers" sortOptions={ADMIN_SORT_OPTIONS.CUSTOMER} activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort}
          />
          {loading ? <StateBanner tone="loading" message="Searching customers..." /> : (
            <DataTable
              caption="Customer directory" columns={columns} rows={customers} rowKey={(c) => c._id}
              emptyMessage={pq.query ? 'No matching customers found.' : 'No customers registered yet.'}
              emptyAction={emptyAction}
              pagination={{ ...data.pagination, onPageChange: pq.setPage, onLimitChange: pq.setLimit, itemLabel: 'customers' }}
            />
          )}
          <StickyActionBar className="md:hidden">
            <Button variant="accent" onClick={() => setShowForm(true)}>+ New Customer</Button>
          </StickyActionBar>
        </>
      )}

      <ConfirmDialog open={confirmOpen} title="Discard Unsaved Changes" message="You have unsaved customer edits in memory. Discard them?" confirmLabel="Discard" danger loading={false} onConfirm={confirmDiscard} onCancel={cancelDiscard} />
    </div>
  );
}
