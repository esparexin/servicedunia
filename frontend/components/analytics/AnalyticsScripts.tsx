'use client';

import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { resolveAnalyticsConfig } from '@servicedunia/contracts';
import type { SiteSettings } from '@/lib/api';
import { isAnalyticsPermitted } from '@/lib/analytics';

/**
 * Loads Google Tag Manager OR GA4 strictly on public routes when valid IDs are configured and permitted.
 */
export function AnalyticsScripts({ settings }: { settings?: SiteSettings }) {
  const pathname = usePathname() || '/';
  const [permitted, setPermitted] = useState(false);

  const config = resolveAnalyticsConfig(settings, {
    NEXT_PUBLIC_GTM_ID: process.env.NEXT_PUBLIC_GTM_ID,
    NEXT_PUBLIC_GA4_ID: process.env.NEXT_PUBLIC_GA4_ID,
    NEXT_PUBLIC_GSC_VERIFICATION: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
    NEXT_PUBLIC_BING_VERIFICATION: process.env.NEXT_PUBLIC_BING_VERIFICATION,
  });

  useEffect(() => {
    Promise.resolve().then(() => {
      setPermitted(isAnalyticsPermitted());
    });
  }, [pathname]);

  if (!permitted || pathname.startsWith('/admin') || pathname.startsWith('/desk') || pathname.startsWith('/jobsheet')) return null;

  if (config.gtmId) {
    return (
      <Script
        id="sd-gtm-loader"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${config.gtmId}');`,
        }}
      />
    );
  }

  if (config.ga4MeasurementId) {
    return (
      <>
        <Script
          id="sd-ga4-src"
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${config.ga4MeasurementId}`}
        />
        <Script
          id="sd-ga4-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${config.ga4MeasurementId}',{anonymize_ip:true});`,
          }}
        />
      </>
    );
  }

  return null;
}
