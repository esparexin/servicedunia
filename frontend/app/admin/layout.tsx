'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  AdminAuthContext,
  clearStoredAdminSession,
  readStoredAdminSession,
  type AdminSessionUser,
} from '@/hooks/useAdminAuth';
import { AdminShell } from '@/components/admin/AdminShell';

export { useAdminAuth as useAuth } from '@/hooks/useAdminAuth';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const isLoginRoute = pathname.startsWith('/admin/login');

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
        router.replace('/admin/login');
      }
    });
    return () => {
      active = false;
    };
  }, [isLoginRoute, pathname, router]);

  const logout = useCallback(() => {
    clearStoredAdminSession();
    setSession({ checked: true, token: null, admin: null });
    router.replace('/admin/login');
  }, [router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (!session.checked) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p role="status" className="text-slate-700 font-semibold">Loading admin panel...</p>
      </div>
    );
  }

  if (!session.token) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p role="status" className="text-slate-700 font-semibold">Redirecting to login...</p>
      </div>
    );
  }

  return (
    <AdminAuthContext.Provider value={{ token: session.token, admin: session.admin, logout }}>
      <AdminShell admin={session.admin} onLogout={logout}>
        {children}
      </AdminShell>
    </AdminAuthContext.Provider>
  );
}
