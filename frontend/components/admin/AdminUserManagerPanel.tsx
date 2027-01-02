'use client';

import { useState } from 'react';
import { APP_ROLE_DEFINITIONS, createAdminSchema, PASSWORD_POLICY, PERMISSIONS, ROLES, updateAdminSchema, type AppRoleAssignment } from '@servicedunia/contracts';
import { adminCreateUser, adminDeleteUser, adminGetUsers, adminUpdateUser, EMPTY_PAGINATION, type AdminUser, type Role } from '@/lib/api';
import { useAdminAuth } from '@/hooks/useAdminAuth';
import { useAsyncResource } from '@/hooks/useAsyncResource';
import { useMutationFeedback } from '@/hooks/useMutationFeedback';
import { usePaginatedQuery } from '@/hooks/usePaginatedQuery';
import { PasswordInputField } from '@/components/auth/PasswordInputField';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { ADMIN_SORT_OPTIONS } from '@/components/admin/PublicationToolbar';
import { Button } from '@/components/ui/Button';
import { PageHeader, SectionCard } from '@/components/ui/Card';
import { FormInput, FormSelect } from '@/components/ui/FormField';
import { ConfirmDialog } from '@/components/ui/ModalDialog';
import { PaginationBar } from '@/components/ui/PaginationBar';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StateBanner } from '@/components/ui/StateBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { UserAppRolesField } from './UserAppRolesField';

interface UserFormState { email: string; password: string; role: Role; appRoles: AppRoleAssignment[] }
const EMPTY_USER_FORM: UserFormState = { email: '', password: '', role: ROLES.ADMIN, appRoles: [] };

export function AdminUserManagerPanel({ embedded = false }: { embedded?: boolean }) {
  const { token, admin: currentAdmin, can } = useAdminAuth();
  const canRead = can(PERMISSIONS.ADMIN_USERS_READ);
  const canManage = can(PERMISSIONS.ADMIN_USERS_MANAGE);
  const [form, setForm] = useState<UserFormState>(EMPTY_USER_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<AdminUser | null>(null);
  const { busy, notice, fieldErrors, clearFieldError, clearNotice, validateField, runMutation, runValidatedMutation } = useMutationFeedback();
  const pq = usePaginatedQuery({ initialFilters: {} });

  const { data, loading, initialLoading, error, errorStatus, reload } = useAsyncResource(
    (signal) => adminGetUsers(token || '', { page: pq.page, limit: pq.limit, q: pq.debouncedQuery, sortBy: pq.sortBy, sortOrder: pq.sortOrder }, signal).then((res) => res.data),
    { items: [] as AdminUser[], pagination: EMPTY_PAGINATION },
    [token, pq.page, pq.limit, pq.debouncedQuery, pq.sortBy, pq.sortOrder],
    Boolean(token && canRead),
  );
  const users = data.items;

  const resetForm = () => { setForm(EMPTY_USER_FORM); setEditId(null); setShowForm(false); clearNotice(); };
  const setField = <K extends keyof UserFormState>(key: K, val: UserFormState[K]) => { clearFieldError(String(key)); setForm((f) => ({ ...f, [key]: val })); };
  const isSelf = (u: AdminUser) => currentAdmin?.email?.toLowerCase() === u.email.toLowerCase();
  const activeSchema = editId ? updateAdminSchema : createAdminSchema;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !canManage) return;
    const msg = `Admin user ${editId ? 'updated' : 'created'} successfully.`;
    const appRoles = form.role === ROLES.SUPER_ADMIN ? [] : form.appRoles;
    const saved = editId
      ? await runValidatedMutation(updateAdminSchema, { email: form.email, role: form.role, appRoles, ...(form.password ? { password: form.password } : {}) }, (v) => adminUpdateUser(token, editId, v), msg)
      : await runValidatedMutation(createAdminSchema, { ...form, appRoles }, (v) => adminCreateUser(token, v), msg);
    if (saved) { resetForm(); reload(); }
  };

  const handleToggleActive = async (user: AdminUser) => {
    const targetId = user._id || user.id;
    if (!token || !targetId || !canManage) return;
    const nextActive = user.isActive === false;
    const updated = await runMutation(() => adminUpdateUser(token, targetId, { isActive: nextActive }), `${user.email} marked ${nextActive ? 'Active' : 'Inactive'}.`);
    if (updated) reload();
  };

  const confirmDelete = async () => {
    const targetId = pendingDelete?._id || pendingDelete?.id;
    if (!token || !pendingDelete || !targetId || !canManage) return;
    const removed = await runMutation(() => adminDeleteUser(token, targetId), `Removed access for ${pendingDelete.email}.`);
    if (removed) { setPendingDelete(null); reload(); }
  };

  const toggleBtn = canManage ? (
    <Button size="sm" variant={showForm ? 'ghost' : 'accent'} onClick={() => (showForm ? resetForm() : setShowForm(true))}>{showForm ? 'Back' : '+ Add User'}</Button>
  ) : undefined;

  return (
    <PermissionGate anyOf={[PERMISSIONS.ADMIN_USERS_READ]} denialMessage="Only administrators with Users access can manage staff accounts.">
    <div className="space-y-3.5">
      {!embedded && <PageHeader title={showForm ? (editId ? 'Edit Team User' : 'New Team User') : 'Users & Access'} action={toggleBtn} />}
      {error && <StateBanner tone="error" message={errorStatus === 403 ? 'Only SUPER_ADMIN can access user management.' : error} onRetry={reload} />}
      {notice && <StateBanner tone={notice.tone} message={notice.message} onDismiss={clearNotice} />}

      {!showForm ? (
        <SearchFilterBar
          query={pq.query} onQueryChange={pq.setQuery} placeholder="Search team users by email..." searchLabel="Search admin users"
          sortOptions={ADMIN_SORT_OPTIONS.USER} activeSort={pq.sortBy} sortOrder={pq.sortOrder} onSortChange={pq.setSort} trailingAction={embedded ? toggleBtn : undefined}
        />
      ) : canManage ? (
        <SectionCard>
          <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <FormInput
              label="Email Address" type="email" required placeholder="staff@servicedunia.com" error={fieldErrors.email}
              value={form.email} onBlur={() => validateField(activeSchema, form, 'email')} onChange={(e) => setField('email', e.target.value)}
            />
            <PasswordInputField
              label={editId ? 'New Password (Optional)' : 'Password'} required={!editId}
              minLength={editId && !form.password ? undefined : PASSWORD_POLICY.MIN_LENGTH} autoComplete="new-password"
              hint={`Min ${PASSWORD_POLICY.MIN_LENGTH} chars (${PASSWORD_POLICY.MAX_UTF8_BYTES} bytes max)`}
              placeholder="Minimum 15 characters" error={fieldErrors.password} value={form.password} onChange={(e) => setField('password', e.target.value)}
            />
            <FormSelect label="Account Role" error={fieldErrors.role} value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}>
              <option value={ROLES.ADMIN}>Staff (App-Scoped Roles)</option>
              <option value={ROLES.SUPER_ADMIN}>Super Admin (Owner)</option>
            </FormSelect>
            <UserAppRolesField accountRole={form.role} value={form.appRoles} disabled={busy} onChange={(appRoles) => setForm((f) => ({ ...f, appRoles }))} />
            <div className="col-span-full flex gap-3">
              <Button type="submit" loading={busy}>{editId ? 'Update User' : 'Save User'}</Button>
              <Button variant="ghost" onClick={resetForm}>Cancel</Button>
            </div>
          </form>
        </SectionCard>
      ) : null}

      {initialLoading ? <StateBanner tone="loading" message="Loading users..." /> : users.length === 0 ? (
        <StateBanner tone="empty" message={pq.debouncedQuery ? `No team users matching "${pq.debouncedQuery}".` : 'No team users found.'} action={pq.debouncedQuery ? <Button size="sm" variant="ghost" onClick={pq.resetAll}>Clear search</Button> : undefined} />
      ) : (
        <div aria-busy={loading} className={`divide-y divide-[var(--brand-border)] border border-[var(--brand-border)] rounded-xl bg-[var(--brand-surface)] transition-opacity ${loading ? 'opacity-70' : ''}`}>
          {users.map((user, idx) => (
            <div key={user._id || user.id || idx} className="px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 flex flex-wrap items-center gap-1.5">
                <p className="font-semibold text-sm text-[var(--brand-text)] truncate mr-1">{user.email}</p>
                <StatusBadge tone={user.role === ROLES.SUPER_ADMIN ? 'info' : 'neutral'}>{user.role.replace('_', ' ')}</StatusBadge>
                <StatusBadge tone={user.isActive !== false ? 'success' : 'danger'}>{user.isActive !== false ? 'Active' : 'Inactive'}</StatusBadge>
                {(user.appRoles || []).map((ar) => (
                  <StatusBadge key={`${ar.app}-${ar.role}`} tone="accent">{APP_ROLE_DEFINITIONS[ar.role]?.label || ar.role}</StatusBadge>
                ))}
              </div>
              {canManage && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <Button variant="secondary" size="sm" onClick={() => { setEditId(user._id || user.id || null); setForm({ email: user.email, password: '', role: user.role, appRoles: user.appRoles || [] }); setShowForm(true); }}>Edit</Button>
                  <Button variant="ghost" size="sm" disabled={busy || isSelf(user)} onClick={() => handleToggleActive(user)}>{user.isActive !== false ? 'Deactivate' : 'Activate'}</Button>
                  <Button variant="danger" size="sm" disabled={busy || isSelf(user)} onClick={() => setPendingDelete(user)}>Remove</Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {!initialLoading && <PaginationBar {...data.pagination} onPageChange={pq.setPage} onLimitChange={pq.setLimit} itemLabel="users" />}
      <ConfirmDialog open={Boolean(pendingDelete)} title="Remove Admin Access" message={`Remove admin access for "${pendingDelete?.email || ''}"?`} confirmLabel="Remove" loading={busy} onConfirm={confirmDelete} onCancel={() => setPendingDelete(null)} />
    </div>
    </PermissionGate>
  );
}
