import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import DiagnosisPopup from '@/components/DiagnosisPopup';
import { getLogos } from '@/lib/api';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'ServiceDunia | Laptop & CCTV Repair in Macherla, Palnadu',
    template: '%s | ServiceDunia',
  },
  description:
    'ServiceDunia offers expert laptop repair, desktop services, CCTV installation, software setup and data recovery in Macherla, Palnadu. Free diagnosis, no hidden charges.',
  keywords: ['laptop repair Macherla', 'CCTV installation Palnadu', 'SSD upgrade near me', 'data recovery Macherla'],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: 'https://servicedunia.com',
    siteName: 'ServiceDunia',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings: any = {};
  try {
    const res = await getLogos();
    settings = res.data || {};
  } catch (_) { }

  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
  const resolveUrl = (path: string) => path.startsWith('http') ? path : `${API_BASE_URL}${path}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: 'ServiceDunia',
    image: settings.headerLogo ? resolveUrl(settings.headerLogo) : 'https://servicedunia.com/logo.png',
    '@id': 'https://servicedunia.com',
    url: 'https://servicedunia.com',
    telephone: '+919876543210',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Main Road',
      addressLocality: 'Macherla',
      addressRegion: 'AP',
      postalCode: '522426',
      addressCountry: 'IN'
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 16.4789,
      longitude: 79.4357
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      opens: '09:00',
      closes: '20:00'
    }
  };

  return (
    <html lang="en">
      <head>
        {settings.favicon && <link rel="icon" href={resolveUrl(settings.favicon)} />}
      </head>
      <body className={`${inter.className} bg-[var(--brand-bg)] text-[var(--brand-text)] antialiased`}>
        <div className="flex flex-col min-h-screen">
          <Header settings={settings} />
          <main className="flex-1">{children}</main>
          <Footer settings={settings} />
        </div>
        <WhatsAppButton />
        <DiagnosisPopup />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
