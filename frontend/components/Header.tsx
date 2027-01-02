'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAVIGATION_CONFIG, resolveBusinessSettings } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { useModalDialog } from '@/hooks/useModalDialog';
import { useQuoteBasket } from '@/hooks/useQuoteBasket';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { CartIcon, CloseIcon } from '@/components/ui/Icons';

export default function Header({ settings }: { settings?: SiteSettings }) {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileMenuId = useId();
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname() || '/';
  const isOpen = openPath === pathname;
  const closeMenu = useCallback(() => setOpenPath(null), []);
  const { dialogRef, handleClose } = useModalDialog(isOpen, closeMenu);
  const biz = resolveBusinessSettings(settings);
  const { totalQuantity, isMounted } = useQuoteBasket();
  const hasCart = isMounted && totalQuantity > 0;
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));
  const logoAlt = `${biz.brandName} — Laptop, MacBook & Desktop Repair in ${biz.address.city}, ${biz.address.district}`;

  useEffect(() => {
    if (!isOpen || typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(min-width: 768px)');
    const onViewportChange = () => { if (mq.matches) setOpenPath(null); };
    onViewportChange();
    mq.addEventListener('change', onViewportChange);
    return () => mq.removeEventListener('change', onViewportChange);
  }, [isOpen]);

  const cartLink = hasCart ? (
    <Link
      href="/quote/basket"
      onClick={closeMenu}
      aria-label={`Quote Cart (${totalQuantity} items)`}
      className={[
        'sd-compact relative inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border whitespace-nowrap',
        'border-[var(--brand-primary)]/35 bg-[var(--brand-primary-light)] px-2.5 py-1.5',
        'text-xs font-semibold text-[var(--brand-primary)] hover:border-[var(--brand-primary)] transition-colors',
      ].join(' ')}
    >
      <CartIcon className="w-4 h-4 shrink-0" />
      <span className="hidden sm:inline">Cart</span>
      <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--brand-primary)] px-1 text-[11px] font-bold text-white tabular-nums">
        {totalQuantity}
      </span>
    </Link>
  ) : null;

  const renderNavLinks = (mobile: boolean) =>
    NAVIGATION_CONFIG.mainNav.map((link) => {
      const active = isActive(link.href);
      const cls = mobile
        ? `block py-2.5 px-2 text-[15px] border-b border-slate-100 ${active ? 'text-[var(--brand-primary)] font-semibold' : 'text-slate-800 font-medium'}`
        : `inline-flex min-h-[40px] items-center rounded-lg px-2.5 lg:px-3 text-[15px] whitespace-nowrap transition-colors ${
            active
              ? 'bg-[var(--brand-primary-light)] text-[var(--brand-primary)] font-semibold underline decoration-2 underline-offset-4'
              : 'text-slate-700 hover:bg-[var(--brand-surface-subtle)] hover:text-[var(--brand-primary)] font-medium'
          }`;
      return <Link key={link.href} href={link.href} aria-current={active ? 'page' : undefined} onClick={mobile ? closeMenu : undefined} className={cls}>{link.label}</Link>;
    });

  const renderBrandLink = () => (
    <Link href="/" onClick={closeMenu} className="flex items-center shrink-0 min-w-0">
      <BrandLogo settings={settings} variant="header" size="md" alt={logoAlt} />
    </Link>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--brand-border)] bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/90">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {renderBrandLink()}
        <div className="ml-auto flex min-w-0 items-center justify-end gap-2 lg:gap-3">
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1 lg:gap-1.5">
            {renderNavLinks(false)}
          </nav>
          {cartLink}
          <button
            type="button"
            onClick={() => setOpenPath(isOpen ? null : pathname)}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
            aria-controls={mobileMenuId}
            className="md:hidden min-w-[44px] min-h-[44px] p-2 inline-flex items-center justify-center text-slate-800 hover:text-[var(--brand-primary)] rounded-lg"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d={isOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        id={mobileMenuId}
        aria-label="Mobile navigation"
        onClose={handleClose}
        onPointerDown={(e) => { if (!menuPanelRef.current?.contains(e.target as Node)) closeMenu(); }}
        className={[
          'sd-dialog fixed inset-0 m-0 h-svh w-screen max-h-none max-w-none overflow-hidden rounded-none border-0',
          'bg-transparent p-0 touch-none backdrop:bg-slate-900/25 backdrop:backdrop-blur-none md:hidden',
        ].join(' ')}
      >
        {isOpen && (
          <div ref={menuPanelRef} className="bg-white border-b border-slate-200 shadow-sm">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 border-b border-slate-200 px-4 sm:px-6">
              {renderBrandLink()}
              <div className="flex items-center gap-1.5">
                {cartLink}
                <button
                  type="button"
                  autoFocus
                  onClick={closeMenu}
                  aria-label="Close navigation menu"
                  className="min-w-[44px] min-h-[44px] p-2 inline-flex items-center justify-center text-slate-800 hover:text-[var(--brand-primary)] rounded-lg"
                >
                  <CloseIcon className="w-5 h-5" />
                </button>
              </div>
            </div>
            <nav aria-label="Mobile navigation" className="px-4 py-3 space-y-1 max-h-[calc(100svh-4rem)] overflow-y-auto overscroll-y-contain touch-pan-y">
              {renderNavLinks(true)}
            </nav>
          </div>
        )}
      </dialog>
    </header>
  );
}
