'use client';

import { useState } from 'react';
import { createAdminSchema, PASSWORD_POLICY, ROLES, updateAdminSchema } from '@servicedunia/contracts';
import { adminCreateUser, adminDeleteUser, adminGetUsers, adminUpdateUser, EMPTY_PAGINATION, type AdminUser, type Role } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { Button } from '@/components/ui/Button';
import { PageHeader, SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { PasswordInputField } from '@/components/auth/PasswordInputField';

export function AdminUserManagerPanel({ embedded = false }: { embedded?: boolean }) {
  const { token, admin: currentAdmin } = useAdminAuth();
  const [form, setForm] = useState<{ email: string; password: string; role: Role }>({ email: '', password: '', role: ROLES.ADMIN });
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, validateField, runMutation, runValidatedMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: {} });

  const { data, loading, initialLoading, error, errorStatus, reload } = useAsyncResource(
    (signal) => adminGetUsers(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((res) => res.data),
    { items: [] as AdminUser[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.sortBy, pq.sortOrder],
    Boolean(token),
  );
  const users = data.items;

  const resetForm = () => { setForm({ email: '', password: '', role: ROLES.ADMIN }); setEditId(null); setShowForm(false); clearNotice(); };
  const isSelf = (u: AdminUser) => currentAdmin?.email?.toLowerCase() === u.email.toLowerCase();
  const activeSchema = editId ? updateAdminSchema : createAdminSchema;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    const msg = `Admin user ${editId ? 'updated' : 'created'} successfully.`;
    const saved = editId
      ? await runValidatedMutation(
          updateAdminSchema,
          { email: form.email, role: form.role, ...(form.password ? { password: form.password } : {}) },
          (v) => adminUpdateUser(token, editId, v),
          msg,
        )
      : await runValidatedMutation(createAdminSchema, form, (v) => adminCreateUser(token, v), msg);
    if (saved) { resetForm(); reload(); }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const targetId = user._id || user.id;
    if (!token || !targetId) return;
    const nextActive = user.isActive === false;
    const updated = await runMutation(() => adminUpdateUser(token, targetId, { isActive: nextActive }), `${user.email} marked ${nextActive ? 'Active' : 'Inactive'}.`);
    if (updated) reload();
  };

  const confirmDelete = async () => {
    const targetId = pendingDelete?._id || pendingDelete?.id;
    if (!token || !pendingDelete || !targetId) return;
    const removed = await runMutation(() => adminDeleteUser(token, targetId), `Removed access for ${pendingDelete.email}.`);
    if (removed) { setPendingDelete(null); reload(); }
  };

  const toggleBtn = (
    <Button size="sm" variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>
      {showForm ? 'Back' : '+ Add User'}
    </Button>
  );

  return (
    <div className="space-y-3.5">
      {!embedded && <PageHeader title={showForm ? (editId ? 'Edit Team User' : 'New Team User') : 'Team Users'} action={toggleBtn} />}
      {error && <StateBanner tone="error" message={errorStatus === 403 ? 'Only SUPER_ADMIN can access user management.' : error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {!showForm ? (
        <SearchFilterBar
          query={pq.query} onQueryChange={pq.setQuery} placeholder="Search team users by email..." searchLabel="Search admin users"
          sortOptions={ADMIN_SORT_OPTIONS.USER} activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort}
          trailingAction={embedded ? toggleBtn : undefined}
        />
      ) : (
        <SectionCard>
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormInput
              label="Email Address" type="email" required placeholder="staff@servicedunia.com"
              error={fieldErrors.email} value={form.email}
              onBlur={() => validateField(activeSchema, form, 'email')}
              onChange={(e) => { clearFieldError('email'); setForm((f) => ({ ...f, email: e.target.value })); }}
            />
            <PasswordInputField
              label={editId ? 'New Password (Optional)' : 'Password'} required={!editId}
              minLength={editId && !form.password ? undefined : PASSWORD_POLICY.MIN_LENGTH}
              autoComplete="new-password"
              hint={`Min ${PASSWORD_POLICY.MIN_LENGTH} chars (${PASSWORD_POLICY.MAX_UTF8_BYTES} bytes max)`}
              placeholder="Minimum 15 characters" error={fieldErrors.password} value={form.password}
              onChange={(e) => { clearFieldError('password'); setForm((f) => ({ ...f, password: e.target.value })); }}
            />
            <FormSelect label="Role" error={fieldErrors.role} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
              <option value={ROLES.ADMIN}>Admin</option>
              <option value={ROLES.SUPER_ADMIN}>Super Admin</option>
            </FormSelect>
            <div className="col-span-full flex gap-3">
              <Button type="submit" loading={busy}>{editId ? 'Update User' : 'Save User'}</Button>
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      )}

      {initialLoading ? <StateBanner tone="loading" message="Loading users..." /> : users.length === 0 ? (
        <StateBanner tone="empty" message={pq.debouncedQuery ? `No team users matching "${pq.debouncedQuery}".` : 'No team users found.'} action={pq.debouncedQuery ? <Button size="sm" variant="ghost" onClick={pq.resetAll}>Clear search</Button> : undefined} />
      ) : (
        <div aria-busy={loading} className={`divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-[var(--brand-surface)] transition-opacity ${loading ? 'opacity-70' : ''}`}>
          {users.map((user, idx) => (
            <div key={user._id || user.id || idx} className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 flex flex-wrap items-center gap-2">
                <p className="font-semibold text-sm text-[var(--brand-text)] truncate">{user.email}</p>
                <StatusBadge tone={user.role === ROLES.SUPER_ADMIN ? 'info' : 'neutral'}>{user.role.replace('_', ' ')}</StatusBadge>
                <StatusBadge tone={user.isActive !== false ? 'success' : 'danger'}>{user.isActive !== false ? 'Active' : 'Inactive'}</StatusBadge>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Button variant="secondary" size="sm" onClick={() => { setEditId(user._id || user.id || null); setForm({ email: user.email, password: '', role: user.role }); setShowForm(true); }}>Edit</Button>
                <Button variant="ghost" size="sm" disabled={busy || isSelf(user)} onClick={() => handleToggleActive(user)}>{user.isActive !== false ? 'Deactivate' : 'Activate'}</Button>
                <Button variant="danger" size="sm" disabled={busy || isSelf(user)} onClick={() => setPendingDelete(user)}>Remove</Button>
              </div>
            </div>
          ))}
        </div>
      )}
      {!initialLoading && <PaginationBar {...data.pagination} onPageChange={pq.setPage} onLimitChange={pq.setLimit} itemLabel="users" />}
      <ConfirmDialog open={Boolean(pendingDelete)} title="Remove Admin Access" message={`Remove admin access for "${pendingDelete?.email || ''}"?`} confirmLabel="Remove" loading={busy} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
  );
}
