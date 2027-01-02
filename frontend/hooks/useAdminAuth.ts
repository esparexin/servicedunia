'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { hasAnyPermission, hasPermission, type AppRoleAssignment, type Permission, type Role } from '@servicedunia/contracts';
import { adminLogout } from '@/lib/api';
import { onStaffSessionExpired } from '@/lib/http-client';
import { adminGetProfile } from '@/lib/rbac-api';

export interface AdminSessionUser {
  id?: string;
  _id?: string;
  email: string;
  role: Role | string;
  appRoles?: AppRoleAssignment[];
  effectivePermissions?: string[];
  isActive?: boolean;
}

export interface AdminSession { token: string | null; admin: AdminSessionUser | null }

const inMemoryDrafts = new Map<string, unknown>();
export const setInMemoryDraft = <T,>(key: string, value: T): void => { inMemoryDrafts.set(key, value); };
export const getInMemoryDraft = <T,>(key: string): T | undefined => inMemoryDrafts.get(key) as T | undefined;
export const deleteInMemoryDraft = (key: string): void => { inMemoryDrafts.delete(key); };
export const clearAllInMemoryDrafts = (): void => { inMemoryDrafts.clear(); };

export interface AdminAuthContextValue extends AdminSession {
  sessionExpired: boolean;
  logout: () => void;
  completeReAuth: (nextToken: string, nextAdmin: AdminSessionUser) => boolean;
  can: (perm: Permission) => boolean;
  canAny: (perms: readonly Permission[]) => boolean;
}

export const AdminAuthContext = createContext<AdminAuthContextValue>({
  token: null, admin: null, sessionExpired: false, logout: () => {}, completeReAuth: () => false, can: () => false, canAny: () => false,
});

/** Read normalized admin session from localStorage without throwing on corrupted data. */
export function readStoredAdminSession(): AdminSession {
  if (typeof window === 'undefined') return { token: null, admin: null };
  const storedToken = localStorage.getItem('adminToken');
  const storedUser = localStorage.getItem('adminUser');
  const hasValidToken = Boolean(storedToken && storedToken !== 'undefined' && storedToken !== 'null');
  if (hasValidToken && storedUser) {
    try {
      const parsed = JSON.parse(storedUser) as { data?: AdminSessionUser; token?: string; email?: string; role?: string };
      const normalized = parsed?.data && parsed?.token ? parsed.data : (parsed as AdminSessionUser);
      if (normalized?.email && normalized?.role) return { token: storedToken, admin: normalized };
    } catch {
      // Clear corrupted session entries below
    }
  }
  return { token: null, admin: null };
}

/** Clear persisted admin authentication keys and all sensitive in-memory form drafts. */
export function clearStoredAdminSession(): void {
  clearAllInMemoryDrafts();
  if (typeof window === 'undefined') return;
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
}

/** Shared staff session guard with live RBAC profile sync for /admin and /desk layouts. */
export function useStaffSessionGuard(loginPath: string) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const isLoginRoute = pathname.startsWith(loginPath);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [session, setSession] = useState<{ checked: boolean; token: string | null; admin: AdminSessionUser | null }>({
    checked: false, token: null, admin: null,
  });

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const current = readStoredAdminSession();
      if (!current.token) clearStoredAdminSession();
      setSession({ checked: true, token: current.token, admin: current.admin });
      if (!current.token && !isLoginRoute) router.replace(loginPath);
    });
    return () => { active = false; };
  }, [isLoginRoute, loginPath, pathname, router]);

  useEffect(() => {
    if (isLoginRoute || !session.token) return undefined;
    const controller = new AbortController();
    adminGetProfile(session.token, controller.signal)
      .then((res) => {
        if (!res?.data) return;
        localStorage.setItem('adminUser', JSON.stringify(res.data));
        setSession((prev) => (prev.token ? { ...prev, admin: res.data } : prev));
      })
      .catch(() => {});
    return () => controller.abort();
  }, [isLoginRoute, pathname, session.token]);

  useEffect(() => {
    if (isLoginRoute) return undefined;
    return onStaffSessionExpired(() => { setSessionExpired(true); });
  }, [isLoginRoute]);

  const logout = useCallback(() => {
    const activeToken = session.token || readStoredAdminSession().token;
    if (activeToken) void adminLogout(activeToken).catch(() => {});
    clearStoredAdminSession();
    setSessionExpired(false);
    setSession({ checked: true, token: null, admin: null });
    router.replace(loginPath);
  }, [loginPath, router, session.token]);

  const completeReAuth = useCallback(
    (nextToken: string, nextAdmin: AdminSessionUser): boolean => {
      const prevEmail = session.admin?.email?.toLowerCase();
      const sameUser = Boolean(prevEmail && nextAdmin.email.toLowerCase() === prevEmail);
      if (!sameUser) clearAllInMemoryDrafts();
      localStorage.setItem('adminToken', nextToken);
      localStorage.setItem('adminUser', JSON.stringify(nextAdmin));
      setSession({ checked: true, token: nextToken, admin: nextAdmin });
      setSessionExpired(false);
      return sameUser;
    },
    [session.admin?.email],
  );

  const can = useCallback((perm: Permission) => hasPermission(session.admin, perm), [session.admin]);
  const canAny = useCallback((perms: readonly Permission[]) => hasAnyPermission(session.admin, perms), [session.admin]);
  const authValue: AdminAuthContextValue = { token: session.token, admin: session.admin, sessionExpired, logout, completeReAuth, can, canAny };

  return { isLoginRoute, session, sessionExpired, logout, completeReAuth, authValue };
}

/** Consume centralized admin authentication and permission context. */
export function useAdminAuth(): AdminAuthContextValue {
  return useContext(AdminAuthContext);
}
