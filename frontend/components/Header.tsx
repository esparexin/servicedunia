'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ANALYTICS_EVENTS, NAVIGATION_CONFIG, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

export default function Header({ settings }: { settings?: SiteSettings }) {
  const [openPath, setOpenPath] = useState<string | null>(null);
  const mobileMenuId = useId();
  const pathname = usePathname() || '/';
  const isOpen = openPath === pathname;
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logoSrc = settings?.headerLogo ? resolveAssetUrl(settings.headerLogo) : brand.headerLogo;
  const [imgSrc, setImgSrc] = useState(logoSrc);
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setOpenPath(null);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-slate-200">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between min-h-16 gap-3">
        <Link href="/" className="flex items-center flex-shrink-0 min-w-0">
          <img
            src={imgSrc}
            alt={`${biz.brandName} Logo`}
            width={168}
            height={62}
            onError={() => imgSrc !== brand.fallbackLogo && setImgSrc(brand.fallbackLogo)}
            className="h-9 sm:h-11 w-auto max-w-[168px] object-contain"
          />
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1 lg:gap-2">
          {NAVIGATION_CONFIG.mainNav.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`px-3 py-2 rounded-lg text-[15px] transition-colors ${
                  active ? 'bg-[#F4FAEB] text-[#2E6F00] font-semibold' : 'text-slate-700 hover:bg-slate-100 font-medium'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center">
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="header_desktop" targetType="phone" href={biz.phoneHref} className="text-sm font-semibold text-[var(--brand-primary)] border border-slate-200 px-4 py-2 rounded-lg hover:bg-slate-50 transition-colors">
            {biz.phoneDisplay}
          </TrackedActionLink>
        </div>

        <button
          type="button"
          onClick={() => setOpenPath(isOpen ? null : pathname)}
          aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isOpen}
          aria-controls={mobileMenuId}
          className="md:hidden min-w-[44px] min-h-[44px] p-2.5 inline-flex items-center justify-center text-slate-800 hover:text-[var(--brand-primary)] hover:bg-slate-100 rounded-lg border border-slate-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d={isOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
          </svg>
        </button>
      </div>

      {isOpen && (
        <nav id={mobileMenuId} aria-label="Mobile navigation" className="md:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 max-h-[calc(100dvh-4rem)] overflow-y-auto">
          {NAVIGATION_CONFIG.mainNav.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setOpenPath(null)}
                className={`block py-2.5 px-3.5 rounded-lg text-[15px] font-semibold ${
                  active ? 'bg-[#EFF6FF] text-[var(--brand-primary)] border border-[#BFDBFE]' : 'bg-slate-50 text-slate-800 border border-slate-200'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="header_mobile" targetType="phone" href={biz.phoneHref} onClick={() => setOpenPath(null)} className="block text-center py-2.5 px-3.5 rounded-lg text-sm font-semibold text-white bg-[var(--brand-primary)]">
            Call {biz.phoneDisplay}
          </TrackedActionLink>
        </nav>
      )}
    </header>
  );
}
