'use client';

import { createContext, useContext } from 'react';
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

/** Consume centralized admin authentication context. */
export function useAdminAuth(): AdminAuthContextValue {
  return useContext(AdminAuthContext);
}
