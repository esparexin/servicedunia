'use client';

import { useState } from 'react';
import type { CustomerDto } from '@servicedunia/contracts';
import { adminCreateCustomer, adminSearchCustomers, adminUpdateCustomer } from '@/lib/operations-api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Card';
import { DataTable, type TableColumn } from '@/components/ui/DataTable';
import { FormInput } from '@/components/ui/FormField';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';

const EMPTY_FORM = { name: '', phone: '', email: '', emailConfirmedWithCustomer: false, reason: '' };

export function CustomerManagerPanel() {
  const { token } = useAdminAuth();
  const [query, setQuery] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const debounced = useDebouncedValue(query.trim(), 250);
  const { busy, notice, clearNotice, runMutation } = useMutationFeedback();

  const { data: customers, loading, error, reload } = useAsyncResource(
    () => adminSearchCustomers(token || '', debounced).then((res) => res.data),
    [] as CustomerDto[],
    [token, debounced],
    Boolean(token),
  );

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const saved = await runMutation(
      () =>
        editId
          ? adminUpdateCustomer(token, editId, {
              name: form.name,
              phone: form.phone,
              email: form.email,
              emailConfirmedWithCustomer: form.emailConfirmedWithCustomer,
              reason: form.reason || undefined,
            })
          : adminCreateCustomer(token, {
              name: form.name,
              phone: form.phone,
              email: form.email,
              emailConfirmedWithCustomer: form.emailConfirmedWithCustomer,
            }),
      `Customer ${editId ? 'updated (active Job Sheet links refreshed/revoked on contact change)' : 'registered'} successfully.`,
    );
    if (saved) {
      resetForm();
      reload();
    }
  };

  const columns: Array<TableColumn<CustomerDto>> = [
    { key: 'name', header: 'Customer', render: (c) => <p className="font-bold text-blue-900">{c.name}</p> },
    { key: 'phone', header: 'Mobile', render: (c) => <span className="text-slate-700 font-medium">{c.phone}</span> },
    { key: 'email', header: 'Email', render: (c) => <span className="text-slate-700 text-xs sm:text-sm">{c.email}</span> },
    { key: 'rev', header: 'Revision', render: (c) => <StatusBadge tone="info">v{c.contactRevision || 1}</StatusBadge> },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (c) => (
        <Button variant="secondary" size="sm" onClick={() => {
          setEditId(c._id);
          setForm({ name: c.name, phone: c.phone, email: c.email, emailConfirmedWithCustomer: false, reason: '' });
          setShowForm(true);
        }}>
          Edit Contact
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-blue-900">Customers</h1>
          <p className="text-slate-600 text-sm">Search existing customers before registering a new record.</p>
        </div>
        <Button variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
          {showForm ? 'Cancel' : '+ New Customer'}
        </Button>
      </div>

      {error && <StateBanner tone="error" message={error} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {showForm && (
        <SectionCard>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <h2 className="col-span-full text-lg font-bold text-blue-900">
              {editId ? 'Update Customer Contact' : 'Register Customer'}
            </h2>
            {editId && (
              <p className="col-span-full text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                Changing mobile or email automatically revokes active Job Sheet access links and supersedes pending approval requests.
              </p>
            )}
            <FormInput label="Full Name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            <FormInput label="Mobile Number" required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            <FormInput label="Email Address" type="email" required value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            {editId && <FormInput label="Update Reason" placeholder="e.g. Customer requested email correction" value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} />}
            <label className="col-span-full flex items-center gap-2 text-sm font-semibold text-slate-800 bg-blue-50 p-3 rounded-xl border border-blue-100 cursor-pointer">
              <input type="checkbox" required checked={form.emailConfirmedWithCustomer} onChange={(e) => setForm((f) => ({ ...f, emailConfirmedWithCustomer: e.target.checked }))} className="w-4 h-4 rounded" />
              <span>Confirmed email address directly with the customer</span>
            </label>
            <div className="col-span-full flex gap-3">
              <Button type="submit" loading={busy}>{editId ? 'Save Changes' : 'Create Customer'}</Button>
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      )}

      <SearchFilterBar query={query} onQueryChange={setQuery} placeholder="Search customers by name, mobile, or email..." searchLabel="Search customers" />
      {loading ? <StateBanner tone="loading" message="Searching customers..." /> : (
        <DataTable caption="Customer directory" columns={columns} rows={customers} rowKey={(c) => c._id} emptyMessage="No matching customers found." />
      )}
    </div>
  );
}
