'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ANALYTICS_EVENTS, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';
import { TrackedActionLink } from '@/components/analytics/TrackedActionLink';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'Blogs', href: '/blog' },
  { label: 'About Us', href: '/about' },
  { label: 'Contact Us', href: '/contact' },
];

export default function Header({ settings }: { settings?: SiteSettings }) {
  const [isOpen, setIsOpen] = useState(false);
  const mobileMenuId = useId();
  const pathname = usePathname() || '/';
  const biz = resolveBusinessSettings(settings);
  const logoUrl = settings?.headerLogo ? resolveAssetUrl(settings.headerLogo) : '/logo.png';
  const isActive = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between min-h-16 sm:min-h-18 gap-3">
        <Link href="/" className="flex items-center gap-2 flex-shrink-0">
          {logoUrl === '/logo.png' ? (
            <Image src="/logo.png" alt={`${biz.brandName} Logo`} width={200} height={56} className="h-10 sm:h-12 w-auto" priority />
          ) : (
            <img src={logoUrl} alt={`${biz.brandName} Logo`} className="h-10 sm:h-12 w-auto" />
          )}
        </Link>

        <nav aria-label="Primary" className="hidden md:flex items-center gap-1 lg:gap-2">
          {NAV_LINKS.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={`px-3.5 py-2.5 rounded-lg text-[15px] transition-colors ${
                  active ? 'bg-blue-50 text-blue-900 font-semibold' : 'text-slate-700 hover:bg-slate-100 font-medium'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="header_desktop" targetType="phone" href={biz.phoneHref} className="text-sm font-semibold text-orange-700 bg-orange-50 border border-orange-200 px-4 py-2.5 rounded-lg hover:bg-orange-100 transition-colors">
            {biz.phoneDisplay}
          </TrackedActionLink>
          <TrackedActionLink eventName={ANALYTICS_EVENTS.WHATSAPP_DIAGNOSIS_CLICK} placement="header_desktop" targetType="whatsapp" href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" className="gradient-brand px-5 py-2.5 rounded-lg text-sm font-bold hover:opacity-95 transition-opacity">
            Free Diagnosis
          </TrackedActionLink>
        </div>

        <div className="md:hidden flex items-center gap-2">
          <TrackedActionLink eventName={ANALYTICS_EVENTS.PHONE_CALL_CLICK} placement="header_mobile" targetType="phone" href={biz.phoneHref} className="flex items-center text-orange-700 font-bold text-sm px-3 py-2 rounded-lg bg-orange-50 border border-orange-200 min-h-[44px]" aria-label={`Call ${biz.brandName}`}>
            Call
          </TrackedActionLink>
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={isOpen}
            aria-controls={mobileMenuId}
            className="min-w-[44px] min-h-[44px] p-2.5 inline-flex items-center justify-center text-slate-700 hover:text-blue-900 hover:bg-blue-50 rounded-lg border border-slate-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d={isOpen ? 'M6 18L18 6M6 6l12 12' : 'M4 6h16M4 12h16M4 18h16'} />
            </svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <nav id={mobileMenuId} aria-label="Mobile navigation" className="md:hidden bg-white border-t border-slate-200 px-4 py-4 shadow-lg">
          <div className="grid grid-cols-2 gap-2 mb-3">
            {NAV_LINKS.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setIsOpen(false)}
                  className={`py-3 px-4 rounded-xl text-[15px] font-semibold text-center ${
                    active ? 'bg-blue-900 text-white shadow-sm' : 'bg-slate-50 text-slate-800 border border-slate-200'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
          <a href={biz.whatsappUrl} target="_blank" rel="noopener noreferrer" onClick={() => setIsOpen(false)} className="block gradient-accent text-white text-center py-3.5 rounded-xl font-bold text-base">
            WhatsApp Free Diagnosis
          </a>
        </nav>
      )}
    </header>
  );
}
