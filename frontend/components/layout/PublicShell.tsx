'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import DiagnosisPopup from '@/components/DiagnosisPopup';
import { AnalyticsScripts } from '@/components/analytics/AnalyticsScripts';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/lib/api';

type PublicShellProps = {
  children: React.ReactNode;
  settings: SiteSettings;
  jsonLd: string;
};

export default function PublicShell({ children, settings, jsonLd }: PublicShellProps) {
  const pathname = usePathname() || '';
  const isIsolatedRoute = pathname.startsWith('/admin') || pathname.startsWith('/jobsheet');

  if (isIsolatedRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="flex flex-col min-h-screen">
        <Header settings={settings} />
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
        <Footer settings={settings} />
      </div>
      <WhatsAppButton settings={settings} />
      <DiagnosisPopup settings={settings} />
      <AnalyticsScripts settings={settings} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </>
  );
}
