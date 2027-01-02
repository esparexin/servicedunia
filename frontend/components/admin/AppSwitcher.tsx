'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  APPS,
  getAuthorizedAppSections,
  resolveStaffActiveApp,
  type StaffAppSection,
} from '@servicedunia/contracts';
import type { AdminSessionUser } from '@/hooks/useAdminAuth';
import { buildDeskUrl, buildMainSiteUrl } from '@/lib/desk-url';

export function resolveAppEntryHref(section: StaffAppSection): string {
  const firstItem = section.items[0];
  if (!firstItem) return '/admin/dashboard';
  if (section.id === APPS.DESK) {
    return buildDeskUrl(firstItem.deskPath || firstItem.href);
  }
  return buildMainSiteUrl(firstItem.href);
}

/** Centralized application switcher showing only applications the staff user can access. */
export function AppSwitcher({
  admin,
  variant = 'sidebar',
  onNavigate,
}: {
  admin: AdminSessionUser | null;
  variant?: 'sidebar' | 'topbar';
  onNavigate?: () => void;
}) {
  const pathname = usePathname() || '/admin/dashboard';
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const authorizedApps = getAuthorizedAppSections(admin);
  const activeAppId = resolveStaffActiveApp(pathname);
  const activeSection = authorizedApps.find((s) => s.id === activeAppId) || authorizedApps[0] || null;
  const canSwitch = authorizedApps.length > 1;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  if (!activeSection) return null;

  return (
    <div ref={containerRef} className={`relative ${variant === 'sidebar' ? 'w-full' : ''}`}>
      <button
        type="button"
        aria-label="Switch application"
        aria-haspopup={canSwitch ? 'menu' : undefined}
        aria-expanded={canSwitch ? open : undefined}
        aria-controls={canSwitch ? menuId : undefined}
        disabled={!canSwitch}
        onClick={() => canSwitch && setOpen((v) => !v)}
        className={`w-full min-h-[40px] flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
          variant === 'sidebar'
            ? 'bg-[var(--brand-surface-subtle)] border-[var(--brand-border)] hover:border-[var(--brand-primary)]'
            : 'bg-[var(--brand-primary-light)] border-[var(--brand-info-border)] hover:border-[var(--brand-primary)]'
        } ${canSwitch ? 'cursor-pointer' : 'cursor-default'}`}
      >
        <span className="min-w-0">
          <span className="block text-xs font-bold text-[var(--brand-primary)] truncate">{activeSection.label}</span>
          {variant === 'sidebar' && (
            <span className="block text-[11px] text-[var(--brand-muted)] truncate">{activeSection.subtitle}</span>
          )}
        </span>
        {canSwitch && (
          <svg className={`w-4 h-4 shrink-0 text-[var(--brand-primary)] transition-transform ${open ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="m6 9 6 6 6-6" />
          </svg>
        )}
      </button>

      {open && canSwitch && (
        <div
          id={menuId}
          role="menu"
          aria-label="Authorized applications"
          className={`absolute z-50 mt-1.5 w-60 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1.5 shadow-[var(--shadow-elevated)] ${
            variant === 'topbar' ? 'left-0' : 'left-0 right-0 w-full'
          }`}
        >
          {authorizedApps.map((section) => {
            const href = resolveAppEntryHref(section);
            const isCurrent = section.id === activeSection.id;
            const isExternal = /^https?:\/\//i.test(href) || section.isDeskOrigin;
            const itemClass = `min-h-[40px] flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs transition-colors ${
              isCurrent
                ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-bold'
                : 'text-[var(--brand-text)] hover:bg-[var(--brand-surface-subtle)] font-semibold'
            }`;
            const content = (
              <>
                <span className="min-w-0">
                  <span className="block truncate">{section.label}</span>
                  <span className="block text-[11px] font-normal text-[var(--brand-muted)] truncate">{section.subtitle}</span>
                </span>
                {isCurrent && <span className="text-[10px] font-bold uppercase tracking-wide shrink-0">Active</span>}
              </>
            );
            return isExternal ? (
              <a
                key={section.id}
                href={href}
                role="menuitem"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => { setOpen(false); onNavigate?.(); }}
                className={itemClass}
              >
                {content}
              </a>
            ) : (
              <Link
                key={section.id}
                href={href}
                role="menuitem"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => { setOpen(false); onNavigate?.(); }}
                className={itemClass}
              >
                {content}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
