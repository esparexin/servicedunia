'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ANALYTICS_EVENTS, NAVIGATION_CONFIG, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export default function Header({ settings }: { settings?: SiteSettings }) {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileMenuId = useId();
  const headerBarRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);
  const pathname = usePathname() || '/';
  const isOpen = openPath === pathname;
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logoSrc = settings?.headerLogo ? resolveAssetUrl(settings.headerLogo) : brand.headerLogo;
  const [failedLogoSrc, setFailedLogoSrc] = useState<string | null>(null);
  const imgSrc = failedLogoSrc === logoSrc ? brand.fallbackLogo : logoSrc;
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpenPath(null);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!headerBarRef.current?.contains(target) && !mobileMenuRef.current?.contains(target)) {
        setOpenPath(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [isOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div ref={headerBarRef} className="relative z-40 bg-white max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between min-h-16 gap-3">
        <Link href="/" onClick={() => setOpenPath(null)} className="flex items-center flex-shrink-0 min-w-0">
          <img
            src={imgSrc}
            alt={`${biz.brandName} Logo`}
            width={168}
            height={62}
            onError={() => failedLogoSrc !== logoSrc && setFailedLogoSrc(logoSrc)}
            className="h-9 sm:h-10 w-auto max-w-[160px] object-contain"
          />
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-2 lg:gap-4">
          {NAVIGATION_CONFIG.mainNav.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`px-2.5 py-2 text-[15px] transition-colors ${
                  active
                    ? 'text-[var(--brand-primary)] font-semibold underline decoration-2 underline-offset-8'
                    : 'text-slate-700 hover:text-[var(--brand-primary)] font-medium'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center">
          <TrackedActionLink
            eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK}
            placement="header_desktop"
            targetType="phone"
            href={biz.phoneHref}
            className="text-sm font-semibold text-[var(--brand-primary)] hover:underline px-2 py-2 whitespace-nowrap"
          >
            {biz.phoneDisplay}
          </TrackedActionLink>
        </div>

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

      {isOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setOpenPath(null)}
            className="fixed inset-0 top-16 z-30 bg-slate-900/25 md:hidden"
          />
          <nav
            ref={mobileMenuRef}
            id={mobileMenuId}
            aria-label="Mobile navigation"
            className="relative z-40 md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1 max-h-[calc(100dvh-4rem)] overflow-y-auto"
          >
          {NAVIGATION_CONFIG.mainNav.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpenPath(null)}
                className={`block py-2.5 px-2 text-[15px] border-b border-slate-100 ${
                  active ? 'text-[var(--brand-primary)] font-semibold' : 'text-slate-800 font-medium'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="header_mobile" targetType="phone" href={biz.phoneHref} onClick={() => setOpenPath(null)} className="block text-center mt-3 py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-[var(--brand-primary)]">
            Call {biz.phoneDisplay}
          </TrackedActionLink>
          </nav>
        </>
      )}
    </header>
  );
}
