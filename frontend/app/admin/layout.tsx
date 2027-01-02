'use client';

import type { ReactNode } from 'react';
import { AdminAuthContext, useStaffSessionGuard } from '@/hooks/useAdminAuth';
import { AdminShell } from '@/components/admin/AdminShell';
import { ReAuthModal } from '@/components/auth/ReAuthModal';

export { useAdminAuth as useAuth } from '@/hooks/useAdminAuth';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { isLoginRoute, session, logout, authValue } = useStaffSessionGuard('/admin/login');

  if (isLoginRoute) return <>{children}</>;

  if (!session.checked || !session.token) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <p role="status" className="text-slate-700 font-semibold">
          {!session.checked ? 'Loading admin panel...' : 'Redirecting to login...'}
        </p>
      </div>
    );
  }

  return (
    <AdminAuthContext.Provider value={authValue}>
      <AdminShell admin={session.admin} onLogout={logout}>
        {children}
      </AdminShell>
      <ReAuthModal />
    </AdminAuthContext.Provider>
  );
}
