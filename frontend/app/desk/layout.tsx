'use client';

import type { ReactNode } from 'react';
import { AdminAuthContext, useStaffSessionGuard } from '@/hooks/useAdminAuth';
import { DeskShell } from '@/components/desk/DeskShell';

export default function DeskLayout({ children }: { children: ReactNode }) {
  const { isLoginRoute, session, logout } = useStaffSessionGuard('/desk/login');

  if (isLoginRoute) return <>{children}</>;

  if (!session.checked || !session.token) {
    return (
      <div className="min-h-screen bg-[var(--brand-bg)] flex items-center justify-center">
        <p role="status" className="text-slate-700 font-semibold">
          {!session.checked ? 'Loading Service Desk...' : 'Redirecting to login...'}
        </p>
      </div>
    );
  }

  return (
    <AdminAuthContext.Provider value={{ token: session.token, admin: session.admin, logout }}>
      <DeskShell admin={session.admin} onLogout={logout}>
        {children}
      </DeskShell>
    </AdminAuthContext.Provider>
  );
}
