'use client';

import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import DiagnosisPopup from '@/components/DiagnosisPopup';
import { usePathname } from 'next/navigation';
import type { SiteSettings } from '@/lib/api';

type PublicShellProps = {
  children: React.ReactNode;
  settings: SiteSettings;
  jsonLd: string;
};

export default function PublicShell({ children, settings, jsonLd }: PublicShellProps) {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');

  if (isAdminRoute) {
    return <>{children}</>;
  }

  return (
    <>
      <div className="flex flex-col min-h-screen">
        <Header settings={settings} />
        <main className="flex-1">{children}</main>
        <Footer settings={settings} />
      </div>
      <WhatsAppButton />
      <DiagnosisPopup />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
    </>
  );
}
