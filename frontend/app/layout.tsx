import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { BUSINESS_SETTINGS, resolveAnalyticsConfig, resolveBrandAssets } from '@servicedunia/contracts';
import { getPublicSettings, resolveAssetUrl } from '@/lib/api';
import { buildLocalBusinessJsonLd, buildOrganizationJsonLd, buildWebSiteJsonLd } from '@/lib/seo';
import PublicShell from '@/components/layout/PublicShell';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-sans' });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], display: 'swap', variable: '--font-display' });

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSettings();
  const analytics = resolveAnalyticsConfig(settings, {
    NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
    NEXT_PUBLIC_GA4_ID: process.env.NEXT_PUBLIC_GA4_ID,
    NEXT_PUBLIC_GSC_VERIFICATION: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
    NEXT_PUBLIC_BING_VERIFICATION: process.env.NEXT_PUBLIC_BING_VERIFICATION,
  });

  const verification: Metadata['verification'] = {};
  if (analytics.gscVerification) verification.google = analytics.gscVerification;
  if (analytics.bingVerification) verification.other = { 'msvalidate.01': analytics.bingVerification };

  return {
    metadataBase: new URL(BUSINESS_SETTINGS.domain),
    title: {
      default: `${BUSINESS_SETTINGS.brandName} | Laptop, MacBook & Desktop Repair in ${BUSINESS_SETTINGS.address.city}`,
      template: `%s | ${BUSINESS_SETTINGS.brandName}`,
    },
    description:
      'ServiceDunia offers trusted laptop repair, MacBook repair, desktop service, and data recovery in Macherla, Palnadu. Share symptoms on WhatsApp before visiting.',
    keywords: [
      'laptop repair Macherla',
      'MacBook repair Palnadu',
      'desktop repair Macherla',
      'data recovery Macherla',
    ],
    verification: Object.keys(verification).length > 0 ? verification : undefined,
    openGraph: {
      type: 'website',
      locale: 'en_IN',
      url: BUSINESS_SETTINGS.domain,
      siteName: BUSINESS_SETTINGS.brandName,
      images: [
        {
          url: settings.headerLogo || resolveBrandAssets(settings).fallbackLogo,
          alt: `${BUSINESS_SETTINGS.brandName} — Laptop, MacBook & Desktop Repair in ${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district}`,
        },
      ],
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSettings();
  const brand = resolveBrandAssets(settings);
  const hasCloudinaryMedia = [
    settings.headerLogo,
    settings.footerLogo,
    ...(settings.heroGallery || []).map((g) => g.secure_url),
    ...(settings.centerGallery || []).map((g) => g.secure_url),
  ].some((u) => typeof u === 'string' && u.includes('res.cloudinary.com'));
  const jsonLd = [
    buildOrganizationJsonLd(settings),
    buildLocalBusinessJsonLd(settings),
    buildWebSiteJsonLd(settings),
  ];

  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${inter.variable} ${plusJakarta.variable}`}>
      <head>
        {hasCloudinaryMedia ? (
          <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        ) : (
          <link rel="dns-prefetch" href="https://res.cloudinary.com" />
        )}
        <link rel="icon" href={settings.favicon ? resolveAssetUrl(settings.favicon) : brand.fallbackFavicon} />
        <link rel="apple-touch-icon" href={settings.favicon ? resolveAssetUrl(settings.favicon) : '/apple-icon.png'} />
      </head>
      <body className="bg-[var(--brand-bg)] text-[var(--brand-text)] antialiased">
        <PublicShell settings={settings} jsonLd={JSON.stringify(jsonLd)}>
          {children}
        </PublicShell>
      </body>
    </html>
  );
}
