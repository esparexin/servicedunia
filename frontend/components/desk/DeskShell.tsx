'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { APPS, getAuthorizedAppSections } from '@servicedunia/contracts';
import type { AdminSessionUser } from '@/hooks/useAdminAuth';
import { AppSwitcher } from '@/components/admin/AppSwitcher';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Button } from '@/components/ui/Button';

export function DeskShell({
  admin,
  onLogout,
  children,
}: {
  admin: AdminSessionUser | null;
  onLogout: () => void;
  children: ReactNode;
}) {
  const pathname = usePathname() || '/desk/job-sheets';
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const menuId = useId();
  const barRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const isOpen = menuOpenPath === pathname;

  const deskSection = getAuthorizedAppSections(admin).find((s) => s.id === APPS.DESK);
  const navItems = deskSection?.items || [];

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpenPath(null);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!barRef.current?.contains(target) && !drawerRef.current?.contains(target)) {
        setMenuOpenPath(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen]);

  const isItemActive = (id: string, href: string) => {
    if (id === 'desk-settings') return false;
    return pathname.startsWith(href.split('?')[0]);
  };

  return (
    <div className="min-h-screen bg-[var(--brand-bg)] text-[var(--brand-text)] flex flex-col">
      <a href="#desk-main" className="skip-link">Skip to Service Desk workspace</a>

      <header className={`${isOpen ? 'sticky top-0' : 'md:sticky md:top-0'} z-40 bg-[var(--brand-surface)] border-b border-[var(--brand-border)] no-print`}>
        <div ref={barRef} className="relative z-40 bg-[var(--brand-surface)] max-w-5xl mx-auto px-3 sm:px-6 flex items-center justify-between min-h-14 gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <Link href={navItems[0]?.href || '/desk/job-sheets'} onClick={() => setMenuOpenPath(null)} className="inline-flex items-center gap-2 shrink-0">
              <BrandLogo size="sm" />
            </Link>
            <div className="hidden min-[360px]:block">
              <AppSwitcher admin={admin} variant="topbar" onNavigate={() => setMenuOpenPath(null)} />
            </div>
            <nav aria-label="Service Desk sections" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = isItemActive(item.id, item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`sd-compact min-h-[36px] inline-flex items-center px-3 py-1 text-sm rounded-lg transition-colors whitespace-nowrap ${
                      active ? 'text-[var(--brand-primary)] font-semibold bg-[var(--brand-primary-light)]' : 'text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)] font-medium'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2.5">
              <span className="text-xs text-[var(--brand-muted)]">{admin?.email}</span>
              <Button variant="ghost" size="sm" onClick={onLogout}>Logout</Button>
            </div>
            <button
              type="button"
              onClick={() => setMenuOpenPath(isOpen ? null : pathname)}
              aria-label={isOpen ? 'Close desk menu' : 'Open desk menu'}
              aria-expanded={isOpen}
              aria-controls={menuId}
              className="md:hidden min-w-[44px] min-h-[44px] p-2 inline-flex items-center justify-center text-[var(--brand-text)] rounded-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d={isOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
              </svg>
            </button>
          </div>
        </div>

        {isOpen && (
          <>
            <div aria-hidden="true" onClick={() => setMenuOpenPath(null)} className="fixed inset-0 top-14 z-30 bg-slate-900/25 md:hidden" />
            <nav ref={drawerRef} id={menuId} aria-label="Mobile desk navigation" className="relative z-40 md:hidden bg-white border-t border-[var(--brand-border)] px-4 py-2 space-y-1.5">
              <div className="pt-1 pb-2 border-b border-[var(--brand-border-subtle)] min-[360px]:hidden">
                <AppSwitcher admin={admin} variant="sidebar" onNavigate={() => setMenuOpenPath(null)} />
              </div>
              {navItems.map((item) => {
                const active = isItemActive(item.id, item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setMenuOpenPath(null)}
                    className={`min-h-[44px] flex items-center px-2 text-sm border-b border-[var(--brand-border-subtle)] ${
                      active ? 'text-[var(--brand-primary)] font-semibold' : 'text-[var(--brand-text)] font-medium'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="flex items-center justify-between gap-2 pt-2 pb-1 px-2">
                <span className="text-xs text-[var(--brand-muted)] truncate">{admin?.email}</span>
                <Button variant="ghost" size="sm" onClick={() => { setMenuOpenPath(null); onLogout(); }}>Logout</Button>
              </div>
            </nav>
          </>
        )}
      </header>

      <main id="desk-main" tabIndex={-1} className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-8 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
