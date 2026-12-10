'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import type { Role } from '@servicedunia/contracts';

export interface AdminSessionUser {
  id?: string;
  name?: string;
  email: string;
  role: Role | string;
}

export interface AdminSession {
  token: string | null;
  admin: AdminSessionUser | null;
}

export interface AdminAuthContextValue extends AdminSession {
  logout: () => void;
}

export const AdminAuthContext = createContext<AdminAuthContextValue>({
  token: null,
  admin: null,
  logout: () => {},
});

/** Read normalized admin session from localStorage without throwing on corrupted data. */
export function readStoredAdminSession(): AdminSession {
  if (typeof window === 'undefined') {
    return { token: null, admin: null };
  }

  const storedToken = localStorage.getItem('adminToken');
  const storedUser = localStorage.getItem('adminUser');
  const hasValidToken = Boolean(storedToken && storedToken !== 'undefined' && storedToken !== 'null');

  if (hasValidToken && storedUser) {
    try {
      const parsed = JSON.parse(storedUser) as {
        data?: AdminSessionUser;
        token?: string;
        email?: string;
        role?: string;
      };
      const normalized = parsed?.data && parsed?.token ? parsed.data : (parsed as AdminSessionUser);
      if (normalized?.email && normalized?.role) {
        return { token: storedToken, admin: normalized };
      }
    } catch {
      // Clear corrupted session entries below
    }
  }

  return { token: null, admin: null };
}

/** Clear persisted admin authentication keys from localStorage. */
export function clearStoredAdminSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('adminToken');
  localStorage.removeItem('adminUser');
}

/** Shared staff session guard for /admin and /desk authenticated layouts. */
export function useStaffSessionGuard(loginPath: string) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const isLoginRoute = pathname.startsWith(loginPath);

  const [session, setSession] = useState<{
    checked: boolean;
    token: string | null;
    admin: AdminSessionUser | null;
  }>({ checked: false, token: null, admin: null });

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const current = readStoredAdminSession();
      if (!current.token) {
        clearStoredAdminSession();
      }
      setSession({ checked: true, token: current.token, admin: current.admin });
      if (!current.token && !isLoginRoute) {
        router.replace(loginPath);
      }
    });
    return () => {
      active = false;
    };
  }, [isLoginRoute, loginPath, pathname, router]);

  const logout = useCallback(() => {
    clearStoredAdminSession();
    setSession({ checked: true, token: null, admin: null });
    router.replace(loginPath);
  }, [loginPath, router]);

  return { isLoginRoute, session, logout };
}

/** Consume centralized admin authentication context. */
export function useAdminAuth(): AdminAuthContextValue {
  return useContext(AdminAuthContext);
}
