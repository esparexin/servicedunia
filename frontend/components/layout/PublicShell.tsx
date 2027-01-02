'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import { AnalyticsScripts } from '@/components/analytics/AnalyticsScripts';
import { QuoteShell } from '@/components/quote/QuoteShell';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/lib/api';
import { SiteSettingsProvider } from '@/components/ui/BrandLogo';

type PublicShellProps = {
  children: React.ReactNode;
  settings: SiteSettings;
  jsonLd: string;
};

export default function PublicShell({ children, settings, jsonLd }: PublicShellProps) {
  const pathname = usePathname() || '';
  const isIsolatedRoute =
    pathname.startsWith('/admin') || pathname.startsWith('/desk') || pathname.startsWith('/jobsheet');
  const isQuoteRoute = pathname === '/quote' || pathname.startsWith('/quote/');

  if (isIsolatedRoute) {
    return <SiteSettingsProvider value={settings}>{children}</SiteSettingsProvider>;
  }

  return (
    <SiteSettingsProvider value={settings}>
      {isQuoteRoute ? (
        <QuoteShell settings={settings}>{children}</QuoteShell>
      ) : (
        <>
          <div className="flex flex-col min-h-screen">
            <Header settings={settings} />
            <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
              {children}
            </main>
            <Footer settings={settings} />
          </div>
          <WhatsAppButton settings={settings} />
        </>
      )}
      <AnalyticsScripts settings={settings} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </SiteSettingsProvider>
  );
}
