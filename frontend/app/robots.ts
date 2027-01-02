import type { MetadataRoute } from 'next';
import { BUSINESS_SETTINGS } from '@servicedunia/contracts';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/desk/', '/api/', '/jobsheet/', '/quote/basket', '/quote/history'],
      },
    ],
    sitemap: `${BUSINESS_SETTINGS.domain}/sitemap.xml`,
    host: BUSINESS_SETTINGS.domain,
  };
}
