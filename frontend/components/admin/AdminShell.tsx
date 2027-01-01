'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import type { AdminSessionUser } from '@/hooks/useAdminAuth';
import { buildDeskUrl } from '@/lib/desk-url';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';

const NAV_ITEMS: Array<{ href: string; label: string; superAdminOnly?: boolean }> = [
  { href: '/admin/dashboard', label: 'Dashboard' },
  { href: buildDeskUrl('/job-sheets'), label: 'Service Desk' },
  { href: '/admin/quotations', label: 'Quotations' },
  { href: '/admin/quote-products', label: 'Quote Catalogue' },
  { href: '/admin/quote-master-data', label: 'Quote Master Data' },
  { href: '/admin/quote-imports', label: 'Quote CSV Imports' },
  { href: '/admin/inquiries', label: 'Inquiries' },
  { href: '/admin/services', label: 'Services' },
  { href: '/admin/categories', label: 'Categories' },
  { href: '/admin/blogs', label: 'Blogs' },
  { href: '/admin/settings', label: 'Settings' },
];

export function AdminShell({
  admin,
  onLogout,
  children,
}: {
  admin: AdminSessionUser | null;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname() || '/admin/dashboard';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarId = useId();
  const visibleNavItems = NAV_ITEMS.filter((item) => !item.superAdminOnly || admin?.role === 'SUPER_ADMIN');
  const currentSection = visibleNavItems.find((item) => pathname.startsWith(item.href))?.label || 'Admin Dashboard';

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
          className={`fixed inset-y-0 left-0 z-40 w-64 bg-[var(--brand-surface)] border-r border-[var(--brand-border)] text-[var(--brand-text)] transform transition-transform duration-300 ease-in-out ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          } lg:translate-x-0 lg:static lg:z-auto flex flex-col`}
        >
          <div className="px-3.5 lg:px-4 py-3.5 border-b border-[var(--brand-border)] flex items-center justify-between gap-2">
            <Link href="/admin/dashboard" onClick={() => setSidebarOpen(false)} className="inline-flex items-center gap-1.5 lg:gap-2 min-w-0 shrink-0">
              <BrandLogo size="xs" />
              <span className="whitespace-nowrap shrink-0 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)] border-l border-[var(--brand-border)] pl-1.5 lg:pl-2">Admin</span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[var(--brand-muted)] hover:bg-slate-100"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {visibleNavItems.map((item) => {
              const active =
                pathname.startsWith(item.href) ||
                (item.href === '/admin/settings' &&
                  (pathname.startsWith('/admin/about') || pathname.startsWith('/admin/users')));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                  className={`min-h-[44px] flex items-center rounded-lg px-3.5 py-2.5 text-sm transition-colors ${
                    active ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-semibold' : 'text-[var(--brand-muted)] hover:bg-slate-100 hover:text-[var(--brand-text)] font-medium'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-[var(--brand-border)] px-4 py-3 flex items-center justify-between gap-2 text-xs text-[var(--brand-muted)]">
            <span className="truncate">
              Role: <span className="text-[var(--brand-primary)] font-semibold">{admin?.role || 'ADMIN'}</span>
            </span>
            <Button variant="ghost" size="sm" className="lg:hidden" onClick={() => { setSidebarOpen(false); onLogout(); }}>Logout</Button>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar overlay"
            className="fixed inset-0 z-30 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Toggle admin menu"
                  aria-expanded={sidebarOpen}
                  aria-controls={sidebarId}
                  onClick={() => setSidebarOpen((value) => !value)}
                  className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-slate-100 lg:hidden"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <span className="text-base sm:text-lg font-semibold text-[var(--brand-text)]">{currentSection}</span>
              </div>

              <div className="hidden lg:flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-medium text-[var(--brand-text)]">{admin?.role === 'SUPER_ADMIN' ? 'Super Admin' : 'Staff Admin'}</p>
                  <p className="text-xs text-[var(--brand-muted)]">{admin?.email}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={onLogout}>Logout</Button>
              </div>
            </div>
          </header>

          <main id="admin-main" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 md:p-8 focus:outline-none">
            <div className="mx-auto max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </div>
  );
}
