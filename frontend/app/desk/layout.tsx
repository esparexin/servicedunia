'use client';

import type { ReactNode } from 'react';
import { AdminAuthContext, useStaffSessionGuard } from '@/hooks/useAdminAuth';
import { ReAuthModal } from '@/components/auth/ReAuthModal';
import { DeskShell } from '@/components/desk/DeskShell';

export default function DeskLayout({ children }: { children: ReactNode }) {
  const { isLoginRoute, session, sessionExpired, logout, completeReAuth } = useStaffSessionGuard('/desk/login');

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
    <AdminAuthContext.Provider value={{ token: session.token, admin: session.admin, sessionExpired, logout, completeReAuth }}>
      <DeskShell admin={session.admin} onLogout={logout}>
        {children}
      </DeskShell>
      <ReAuthModal />
    </AdminAuthContext.Provider>
  );
}
