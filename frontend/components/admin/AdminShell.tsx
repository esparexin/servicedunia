'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { getAuthorizedAppSections, resolveStaffActiveApp } from '@servicedunia/contracts';
import type { AdminSessionUser } from '@/hooks/useAdminAuth';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';
import { CloseIcon, MenuIcon } from '@/components/ui/Icons';
import { AppSwitcher } from './AppSwitcher';

export function AdminShell({ admin, onLogout, children }: { admin: AdminSessionUser | null; onLogout: () => void; children: ReactNode }) {
  const pathname = usePathname() || '/admin/dashboard';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarId = useId();

  const authorizedApps = getAuthorizedAppSections(admin);
  const activeAppId = resolveStaffActiveApp(pathname);
  const activeSection = authorizedApps.find((s) => s.id === activeAppId) || null;
  const visibleItems = activeSection?.items || [];
  const currentSection =
    visibleItems.find((item) => item.matchPrefixes.some((p) => pathname.startsWith(p)))?.label ||
    activeSection?.label ||
    'Staff Workspace';

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setSidebarOpen(false); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sidebarOpen]);

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] text-[var(--brand-text)]">
      <a href="#admin-main" className="skip-link">Skip to admin workspace</a>
      <div className="flex min-h-screen">
        <aside
          id={sidebarId}
          aria-label="Admin sidebar"
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[var(--brand-surface)] border-r border-[var(--brand-border)] text-[var(--brand-text)] transform transition-transform duration-200 ease-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 lg:static lg:z-auto flex flex-col`}
        >
          <div className="px-4 py-3.5 border-b border-[var(--brand-border-subtle)] flex items-center justify-between gap-2">
            <Link href={visibleItems[0]?.href || '/admin/dashboard'} onClick={() => setSidebarOpen(false)} className="inline-flex items-center gap-2 min-w-0 shrink-0">
              <BrandLogo size="xs" />
              <span className="whitespace-nowrap shrink-0 rounded-md bg-[var(--brand-primary-light)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                {admin?.role === 'SUPER_ADMIN' ? 'Owner' : 'Staff'}
              </span>
            </Link>
            <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)]">
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          <div className="px-3 py-3 border-b border-[var(--brand-border-subtle)]">
            <AppSwitcher admin={admin} variant="sidebar" onNavigate={() => setSidebarOpen(false)} />
          </div>

          <nav aria-label="Application sections" className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
            {activeSection && (
              <p className="px-2.5 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">
                {activeSection.label}
              </p>
            )}
            {visibleItems.map((item, index) => {
              if (item.group && visibleItems[index - 1]?.group === item.group) return null;
              const links = item.group ? visibleItems.filter(link => link.group === item.group) : [item];
              const content = links.map(item => {
                const active = item.matchPrefixes.some((prefix) => pathname.startsWith(prefix));
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setSidebarOpen(false)}
                    className={`min-h-[40px] flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${
                      active
                        ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-semibold'
                        : 'text-[var(--brand-muted)] hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-text)] font-medium'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              });
              return item.group ? (
                <details key={item.group} open={links.some(link => pathname.startsWith(link.href))}>
                  <summary className="cursor-pointer px-3 py-3 text-sm font-semibold">{item.group}</summary>
                  <div className="ml-3 border-l border-[var(--brand-border)]">{content}</div>
                </details>
              ) : content;
            })}
            {visibleItems.length === 0 && (
              <p className="px-3 py-2 text-xs text-[var(--brand-muted)]">
                {authorizedApps.length === 0 ? 'No application permissions assigned.' : 'Switch to an authorized application above.'}
              </p>
            )}
          </nav>

          <div className="border-t border-[var(--brand-border-subtle)] px-4 py-3 flex items-center justify-between gap-2 text-xs text-[var(--brand-muted)]">
            <span className="truncate">Role: <span className="text-[var(--brand-primary)] font-semibold">{admin?.role === 'SUPER_ADMIN' ? 'Owner' : 'Staff'}</span></span>
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => { setSidebarOpen(false); onLogout(); }}>Logout</Button>
          </div>
        </aside>

        {sidebarOpen && <button type="button" aria-label="Close sidebar overlay" className="fixed inset-0 z-30 bg-slate-900/35 lg:hidden" onClick={() => setSidebarOpen(false)} />}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-[var(--brand-border)] bg-[var(--brand-surface)]/95 backdrop-blur-sm px-4 py-2.5 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  aria-label="Toggle admin menu"
                  aria-expanded={sidebarOpen}
                  aria-controls={sidebarId}
                  onClick={() => setSidebarOpen((v) => !v)}
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)] lg:hidden"
                >
                  <MenuIcon className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0 truncate">
                  {activeSection && <span className="hidden sm:inline font-medium text-[var(--brand-muted)]">{activeSection.label}</span>}
                  {activeSection && <span className="hidden sm:inline text-[var(--brand-border-strong)]" aria-hidden="true">/</span>}
                  <span className="font-semibold text-[var(--brand-text)] truncate">{currentSection}</span>
                </div>
              </div>
              <div className="hidden lg:flex items-center gap-3">
                <div className="text-right">
                  <p className="text-xs font-semibold text-[var(--brand-text)]">{admin?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Staff Account'}</p>
                  <p className="text-[11px] text-[var(--brand-muted)]">{admin?.email}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={onLogout}>Logout</Button>
              </div>
            </div>
          </header>
          <main id="admin-main" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 focus:outline-none">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
