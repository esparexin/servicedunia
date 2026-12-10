import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';
import { getLogos, resolveAssetUrl, type SiteSettings } from '@/lib/api';
import PublicShell from '@/components/layout/PublicShell';

const inter = Inter({ subsets: ['latin'], display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: `${BUSINESS_SETTINGS.brandName} | Laptop & CCTV Repair in ${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district}`,
    template: `%s | ${BUSINESS_SETTINGS.brandName}`,
  },
  description:
    'ServiceDunia offers expert laptop repair, desktop services, CCTV installation, software setup and data recovery in Macherla, Palnadu. Free diagnosis, no hidden charges.',
  keywords: ['laptop repair Macherla', 'CCTV installation Palnadu', 'SSD upgrade near me', 'data recovery Macherla'],
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: BUSINESS_SETTINGS.domain,
    siteName: BUSINESS_SETTINGS.brandName,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let settings: SiteSettings = {};
  try {
    const res = await getLogos();
    settings = res.data || {};
  } catch { }

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: BUSINESS_SETTINGS.brandName,
    image: settings.headerLogo ? resolveAssetUrl(settings.headerLogo) : `${BUSINESS_SETTINGS.domain}/logo.png`,
    '@id': BUSINESS_SETTINGS.domain,
    url: BUSINESS_SETTINGS.domain,
    telephone: BUSINESS_SETTINGS.phoneDisplay,
    address: {
      '@type': 'PostalAddress',
      streetAddress: BUSINESS_SETTINGS.address.street,
      addressLocality: BUSINESS_SETTINGS.address.city,
      addressRegion: BUSINESS_SETTINGS.address.stateCode,
      postalCode: BUSINESS_SETTINGS.address.postalCode,
      addressCountry: BUSINESS_SETTINGS.address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: BUSINESS_SETTINGS.geo.latitude,
      longitude: BUSINESS_SETTINGS.geo.longitude,
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: BUSINESS_SETTINGS.openingHours.days,
      opens: BUSINESS_SETTINGS.openingHours.opens,
      closes: BUSINESS_SETTINGS.openingHours.closes,
    },
  };

  return (
    <html lang="en">
      <head>
        {settings.favicon && <link rel="icon" href={resolveAssetUrl(settings.favicon)} />}
      </head>
      <body className={`${inter.className} bg-[var(--brand-bg)] text-[var(--brand-text)] antialiased`}>
        <PublicShell settings={settings} jsonLd={JSON.stringify(jsonLd)}>
          {children}
        </PublicShell>
      </body>
    </html>
  );
}
