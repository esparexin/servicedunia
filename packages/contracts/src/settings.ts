import { CONTENT_STATUS, SEO_LIMITS } from './enums.js';
import {
  CANONICAL_SITE_URL,
  DESK_SITE_URL,
  isPermittedCanonicalUrl,
} from './canonical-url.js';
import type { SiteSettingsDto } from './schemas/site-settings.js';

const OFFICIAL_CONTACT_DIGITS = '917901546167';

export function formatWhatsAppDisplay(whatsappNumber: string = OFFICIAL_CONTACT_DIGITS): string {
  const digits = whatsappNumber.replace(/\D/g, '') || OFFICIAL_CONTACT_DIGITS;
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  return `+${digits}`;
}

export const BUSINESS_SETTINGS = {
  brandName: 'ServiceDunia',
  domain: CANONICAL_SITE_URL,
  deskDomain: DESK_SITE_URL,
  phoneDisplay: formatWhatsAppDisplay(OFFICIAL_CONTACT_DIGITS),
  phoneHref: `tel:+${OFFICIAL_CONTACT_DIGITS}`,
  whatsappNumber: OFFICIAL_CONTACT_DIGITS,
  whatsappDiagnosisMessage: 'Hi ServiceDunia, I would like a free device diagnosis.',
  email: 'support@servicedunia.com',
  address: {
    street: 'Main Road, ICICI Bank Building, NMR Plaza',
    city: 'Macherla',
    district: 'Palnadu',
    state: 'Andhra Pradesh',
    stateCode: 'AP',
    postalCode: '522426',
    country: 'IN',
  },
  geo: {
    latitude: 16.470440762015613,
    longitude: 79.43290008632346,
  },
  googleMapsUrl: 'https://www.google.com/maps/dir/?api=1&destination=16.470440762015613,79.43290008632346',
  googleMapsEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3826.1001431849336!2d79.43030967587501!3d16.470466128570543!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x8fac30fb3b4b2cd9%3A0xc56c5a3cd0c3ef2a!2sServiceDunia!5e0!3m2!1sen!2sin!4v1798302129656!5m2!1sen!2sin',
  googleBusinessProfileUrl: 'https://www.google.com/maps?cid=14225844540203593514',
  openingHours: {
    label: 'Mon - Sat: 9 AM - 7 PM',
    days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const,
    opens: '09:00',
    closes: '19:00',
  },
  serviceAreas: ['Macherla', 'Palnadu'] as const,
} as const;

export const BRAND_ASSETS = {
  cloudinaryFolder: 'servicedunia/branding',
  logoUrl: 'https://res.cloudinary.com/x5lea85k/image/upload/v1796903004/servicedunia/branding/lq00u7p5gss9rhjhadle.png',
  faviconUrl: '/icon.png',
  localLogo: '/logo.png',
  localFavicon: '/icon.png',
  palette: {
    primaryBlue: '#008cbb',
    accessibleBlue: '#006d91',
    greenAccent: '#27bb36',
    accessibleGreen: '#177820',
  },
} as const;

export function resolveBrandAssets(siteSettings?: SiteSettingsDto | null) {
  return {
    headerLogo: siteSettings?.headerLogo || BRAND_ASSETS.logoUrl,
    footerLogo: siteSettings?.footerLogo || siteSettings?.headerLogo || BRAND_ASSETS.logoUrl,
    favicon: siteSettings?.favicon || BRAND_ASSETS.faviconUrl,
    fallbackLogo: BRAND_ASSETS.localLogo,
    fallbackFavicon: BRAND_ASSETS.localFavicon,
  };
}

export const NAVIGATION_CONFIG = {
  mainNav: [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: 'About Us', href: '/about' },
    { label: 'Contact Us', href: '/contact' },
  ] as const,
  footerCompany: [
    { label: 'Home', href: '/' },
    { label: 'About Us', href: '/about' },
    { label: 'Contact Us', href: '/contact' },
  ] as const,
  footerServices: [
    { label: 'Laptop Repair', href: '/services/laptop-repair' },
    { label: 'MacBook Repair', href: '/services/macbook-repair' },
    { label: 'Desktop Repair', href: '/services/desktop-repair' },
    { label: 'Data Recovery', href: '/services/data-recovery' },
    { label: 'All Repair Services', href: '/services' },
  ] as const,
} as const;

export function buildWhatsAppUrl(
  message: string = BUSINESS_SETTINGS.whatsappDiagnosisMessage,
  whatsappNumber: string = BUSINESS_SETTINGS.whatsappNumber,
): string {
  const digits = whatsappNumber.replace(/\D/g, '') || BUSINESS_SETTINGS.whatsappNumber;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function resolveBusinessSettings(siteSettings?: SiteSettingsDto | null) {
  const phoneDisplay = siteSettings?.phoneDisplay || BUSINESS_SETTINGS.phoneDisplay;
  const phoneDigits = phoneDisplay.replace(/[^\d+]/g, '');
  const whatsappNumber = siteSettings?.whatsappNumber || BUSINESS_SETTINGS.whatsappNumber;
  const whatsappDiagnosisMessage = siteSettings?.whatsappDiagnosisMessage || BUSINESS_SETTINGS.whatsappDiagnosisMessage;
  const city = siteSettings?.city || BUSINESS_SETTINGS.address.city;
  const district = siteSettings?.district || BUSINESS_SETTINGS.address.district;
  const publishedAreas = Array.isArray(siteSettings?.serviceAreas)
    ? siteSettings.serviceAreas
        .filter((area) => area.status === CONTENT_STATUS.PUBLISHED)
        .map((area) => area.name.trim())
        .filter(Boolean)
    : [];
  const serviceAreas =
    publishedAreas.length > 0
      ? Array.from(new Set([...publishedAreas, district].filter(Boolean)))
      : Array.from(new Set([city, district].filter(Boolean)));

  return {
    brandName: siteSettings?.brandName || BUSINESS_SETTINGS.brandName,
    domain: BUSINESS_SETTINGS.domain,
    phoneDisplay,
    phoneHref: phoneDigits ? `tel:${phoneDigits}` : BUSINESS_SETTINGS.phoneHref,
    whatsappNumber,
    whatsappDisplay: formatWhatsAppDisplay(whatsappNumber),
    whatsappDiagnosisMessage,
    whatsappUrl: buildWhatsAppUrl(whatsappDiagnosisMessage, whatsappNumber),
    email: siteSettings?.email || BUSINESS_SETTINGS.email,
    address: {
      street: siteSettings?.streetAddress || BUSINESS_SETTINGS.address.street,
      city,
      district,
      state: siteSettings?.state || BUSINESS_SETTINGS.address.state,
      stateCode: siteSettings?.stateCode || BUSINESS_SETTINGS.address.stateCode,
      postalCode: siteSettings?.postalCode || BUSINESS_SETTINGS.address.postalCode,
      country: BUSINESS_SETTINGS.address.country,
    },
    geo: BUSINESS_SETTINGS.geo,
    openingHours: {
      label: siteSettings?.openingHoursLabel || BUSINESS_SETTINGS.openingHours.label,
      days: BUSINESS_SETTINGS.openingHours.days,
      opens: BUSINESS_SETTINGS.openingHours.opens,
      closes: BUSINESS_SETTINGS.openingHours.closes,
    },
    googleMapsUrl: isValidGoogleMapsLink(siteSettings?.googleMapsUrl) && siteSettings?.googleMapsUrl?.trim()
      ? siteSettings.googleMapsUrl.trim()
      : BUSINESS_SETTINGS.googleMapsUrl,
    googleMapsEmbedUrl: isTrustedGoogleMapsEmbedUrl(siteSettings?.googleMapsEmbedUrl) && siteSettings?.googleMapsEmbedUrl?.trim()
      ? siteSettings.googleMapsEmbedUrl.trim()
      : BUSINESS_SETTINGS.googleMapsEmbedUrl,
    googleBusinessProfileUrl: isValidGoogleMapsLink(siteSettings?.googleBusinessProfileUrl) && siteSettings?.googleBusinessProfileUrl?.trim()
      ? siteSettings.googleBusinessProfileUrl.trim()
      : BUSINESS_SETTINGS.googleBusinessProfileUrl,
    serviceAreas,
  };
}

const TRUSTED_MAPS_EMBED_HOSTS = new Set(['www.google.com', 'maps.google.com']);
const TRUSTED_MAPS_LINK_HOSTS = new Set([
  'www.google.com',
  'maps.google.com',
  'google.com',
  'maps.app.goo.gl',
  'goo.gl',
  'g.page',
]);

/** Validates an optional Google Maps embed URL against trusted Google hosts and embed paths. */
export function isTrustedGoogleMapsEmbedUrl(value?: string | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || !TRUSTED_MAPS_EMBED_HOSTS.has(parsed.hostname)) return false;
    if (parsed.pathname.startsWith('/maps/embed')) return true;
    return parsed.pathname === '/maps' && parsed.searchParams.get('output') === 'embed';
  } catch {
    return false;
  }
}

/** Validates an optional Google Maps or Google Business Profile HTTPS link against trusted Google domains. */
export function isValidGoogleMapsLink(value?: string | null): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && TRUSTED_MAPS_LINK_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

export { isPermittedCanonicalUrl };

const GTM_ID_RE = /^GTM-[A-Z0-9]{4,16}$/;
const GA4_ID_RE = /^G-[A-Z0-9]{4,16}$/;

export function resolveAnalyticsConfig(
  siteSettings?: SiteSettingsDto | null,
  env: Record<string, string | undefined> = {},
) {
  const rawGtm = (siteSettings?.gtmId || env.NEXT_PUBLIC_GTM_ID || '').trim();
  const rawGa4 = (siteSettings?.ga4MeasurementId || env.NEXT_PUBLIC_GA4_ID || '').trim();
  const gscVerification = (siteSettings?.gscVerification || env.NEXT_PUBLIC_GSC_VERIFICATION || '').trim();
  const bingVerification = (siteSettings?.bingVerification || env.NEXT_PUBLIC_BING_VERIFICATION || '').trim();

  return {
    gtmId: GTM_ID_RE.test(rawGtm) ? rawGtm : '',
    ga4MeasurementId: GA4_ID_RE.test(rawGa4) ? rawGa4 : '',
    gscVerification,
    bingVerification,
  };
}

function clampSeoText(value: string, maxLength: number): string {
  const clean = value.trim().replace(/\s+/g, ' ');
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 1).trimEnd()}…` : clean;
}

export function stripBrandSuffix(value: string, brandName: string = BUSINESS_SETTINGS.brandName): string {
  const escaped = brandName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(?:\\s*(?:\\||—|–|-)\\s*${escaped})+$`, 'i');
  return value.trim().replace(/\s+/g, ' ').replace(re, '').trim();
}

export function composePageTitle(
  rawTitle: string,
  { isHome = false, brandName = BUSINESS_SETTINGS.brandName, maxLength = SEO_LIMITS.TITLE_MAX } = {},
): { pageTitle: string; fullTitle: string } {
  const clean = isHome ? rawTitle.trim().replace(/\s+/g, ' ') : stripBrandSuffix(rawTitle, brandName) || rawTitle;
  const suffix = ` | ${brandName}`;
  const pageTitle = isHome ? clampSeoText(clean, maxLength) : clampSeoText(clean, Math.max(10, maxLength - suffix.length));
  return { pageTitle, fullTitle: isHome ? pageTitle : `${pageTitle}${suffix}` };
}
