import type { Metadata } from 'next';
import {
  BUSINESS_SETTINGS,
  SEO_LIMITS,
  composePageTitle,
  resolveBrandAssets,
  resolveBusinessSettings,
  resolveCanonicalUrl,
  type BlogDto,
  type FaqItemDto,
  type PublicQuoteProductDto,
  type ServiceDto,
  type SiteSettingsDto,
} from '@servicedunia/contracts';
import { resolveAssetUrl } from './api';

function resolveAbsoluteUrl(src: string | undefined, fallback: string, domain: string): string {
  const raw = src ? resolveAssetUrl(src) : fallback;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `${domain}${raw.startsWith('/') ? raw : `/${raw}`}`;
}

function toAbsoluteImageList(urls: Array<string | undefined>, domain: string): string[] {
  return Array.from(
    new Set(urls.map((u) => u?.trim()).filter((u): u is string => Boolean(u)).map((u) => resolveAbsoluteUrl(u, u, domain))),
  );
}

function collectImageUrls(images: Array<{ secure_url?: string }> | undefined, domain: string): string[] {
  return toAbsoluteImageList((images || []).map((img) => img.secure_url), domain);
}

function clampText(value: string, maxLength: number): string {
  const clean = value.trim().replace(/\s+/g, ' ');
  return clean.length > maxLength ? `${clean.slice(0, maxLength - 1).trimEnd()}…` : clean;
}

export interface PageSeoInput {
  title: string;
  description: string;
  path: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
}

export function buildPageMetadata(input: PageSeoInput): Metadata {
  const isHome = input.path === '/';
  const { pageTitle, fullTitle } = composePageTitle(input.title, { isHome });
  const description = clampText(input.description, SEO_LIMITS.DESCRIPTION_MAX);
  const canonicalUrl = resolveCanonicalUrl(input.path, input.canonicalUrl);
  const imageUrl = resolveAbsoluteUrl(input.ogImage, resolveBrandAssets().fallbackLogo, BUSINESS_SETTINGS.domain);

  return {
    title: isHome ? { absolute: pageTitle } : pageTitle,
    description,
    alternates: { canonical: canonicalUrl },
    robots: input.noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title: fullTitle, description, url: canonicalUrl, siteName: BUSINESS_SETTINGS.brandName,
      locale: 'en_IN', type: input.ogType || 'website', images: [{ url: imageUrl, alt: fullTitle }],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [imageUrl] },
  };
}

export function buildOrganizationJsonLd(settings?: SiteSettingsDto | null) {
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logo = resolveAbsoluteUrl(settings?.headerLogo, brand.fallbackLogo, biz.domain);
  return {
    '@context': 'https://schema.org', '@type': 'Organization', '@id': `${biz.domain}/#organization`,
    name: biz.brandName, url: biz.domain,
    logo: { '@type': 'ImageObject', url: logo, caption: `${biz.brandName} — Computer & Laptop Repair in ${biz.address.city}` },
    contactPoint: { '@type': 'ContactPoint', telephone: biz.phoneDisplay, email: biz.email, contactType: 'customer service', areaServed: biz.serviceAreas },
    ...(biz.googleBusinessProfileUrl ? { sameAs: [biz.googleBusinessProfileUrl] } : {}),
  };
}

export function buildWebSiteJsonLd(settings?: SiteSettingsDto | null) {
  const biz = resolveBusinessSettings(settings);
  return {
    '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${biz.domain}/#website`,
    url: biz.domain, name: biz.brandName, inLanguage: 'en-IN', publisher: { '@id': `${biz.domain}/#organization` },
  };
}

export function buildLocalBusinessJsonLd(settings?: SiteSettingsDto | null) {
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const logo = resolveAbsoluteUrl(settings?.headerLogo, brand.fallbackLogo, biz.domain);
  const gallery = collectImageUrls([...(settings?.heroGallery || []), ...(settings?.centerGallery || [])], biz.domain);
  const images = gallery.length > 0 ? Array.from(new Set([logo, ...gallery])) : logo;
  return {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', '@id': `${biz.domain}/#localbusiness`,
    parentOrganization: { '@id': `${biz.domain}/#organization` },
    name: biz.brandName, url: biz.domain, image: images, telephone: biz.phoneDisplay, email: biz.email,
    address: {
      '@type': 'PostalAddress', streetAddress: biz.address.street, addressLocality: biz.address.city,
      addressRegion: biz.address.stateCode, postalCode: biz.address.postalCode, addressCountry: biz.address.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: biz.geo.latitude, longitude: biz.geo.longitude },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: biz.openingHours.days, opens: biz.openingHours.opens, closes: biz.openingHours.closes }],
    areaServed: biz.serviceAreas, hasMap: biz.googleMapsUrl,
    ...(biz.googleBusinessProfileUrl ? { sameAs: [biz.googleBusinessProfileUrl] } : {}),
  };
}

export function buildBreadcrumbJsonLd(items: Array<{ label: string; href?: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.href ? { item: `${BUSINESS_SETTINGS.domain}${item.href}` } : {}),
    })),
  };
}

export function buildFaqJsonLd(faqItems?: FaqItemDto[] | null) {
  const valid = (faqItems || []).filter((item) => item.question?.trim() && item.answer?.trim());
  if (valid.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: valid.map((item) => ({
      '@type': 'Question',
      name: item.question.trim(),
      acceptedAnswer: { '@type': 'Answer', text: item.answer.trim() },
    })),
  };
}

export function buildServiceJsonLd(service: ServiceDto, categorySlug: string, settings?: SiteSettingsDto | null) {
  const biz = resolveBusinessSettings(settings);
  const url = `${biz.domain}/services/${categorySlug}/${service.slug}`;
  const publishedBrands = (service.supportedBrands || [])
    .filter((b): b is Exclude<typeof b, string> => typeof b === 'object' && (!b.publicStatus || b.publicStatus === 'PUBLISHED'))
    .map((b) => ({ '@type': 'Brand', name: b.name }));
  const areaServed = Array.from(new Set([...(service.location?.city ? [service.location.city] : []), ...biz.serviceAreas]));
  const svcImages = collectImageUrls(service.images, biz.domain);
  const fallbackImg = service.image?.secure_url ? [resolveAbsoluteUrl(service.image.secure_url, service.image.secure_url, biz.domain)] : [];
  const images = svcImages.length > 0 ? svcImages : fallbackImg;

  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.title,
    description: service.seoDescription || service.shortDescription,
    url,
    ...(images.length > 0 ? { image: images } : {}),
    provider: {
      '@type': 'LocalBusiness',
      '@id': `${biz.domain}/#localbusiness`,
      name: biz.brandName,
      telephone: biz.phoneDisplay,
      address: {
        '@type': 'PostalAddress',
        addressLocality: service.location?.city || biz.address.city,
        addressRegion: service.location?.state || biz.address.state,
        addressCountry: biz.address.country,
      },
    },
    ...(publishedBrands.length > 0 ? { brand: publishedBrands } : {}),
    areaServed,
    ...(service.price
      ? /^\d+(?:\.\d+)?$/.test(service.price.trim())
        ? { offers: { '@type': 'Offer', price: service.price.trim(), priceCurrency: 'INR' } }
        : { offers: { '@type': 'Offer', description: service.price.trim() } }
      : {}),
  };
}

export function buildArticleJsonLd(blog: BlogDto, settings?: SiteSettingsDto | null) {
  const biz = resolveBusinessSettings(settings);
  const brand = resolveBrandAssets(settings);
  const url = `${biz.domain}/blog/${blog.slug}`;
  const galleryImages = collectImageUrls(blog.images, biz.domain);
  const articleImages = galleryImages.length > 0 ? galleryImages : [resolveAbsoluteUrl(blog.image, brand.fallbackLogo, biz.domain)];
  const authorName = (blog.author || '').trim() || `${biz.brandName} Team`;
  const isOrgAuthor = /team|servicedunia/i.test(authorName);
  const about = (blog.tags || []).slice(0, 5).map((tag) => ({ '@type': 'Thing', name: tag.replace(/-/g, ' ') }));
  const mentions = (blog.relatedBrandSlugs || []).slice(0, 10).map((b) => ({
    '@type': 'Brand', name: b.replace(/-/g, ' '), url: `${biz.domain}/brands/${b}`,
  }));

  return {
    '@context': 'https://schema.org',
    '@type': blog.contentType === 'blog' ? 'BlogPosting' : 'Article',
    headline: blog.title,
    description: blog.seoDescription || blog.excerpt || blog.title,
    url,
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    datePublished: blog.createdAt,
    dateModified: blog.updatedAt || blog.createdAt,
    author: isOrgAuthor
      ? { '@type': 'Organization', '@id': `${biz.domain}/#organization`, name: authorName, url: biz.domain }
      : { '@type': 'Person', name: authorName },
    publisher: {
      '@type': 'Organization', '@id': `${biz.domain}/#organization`, name: biz.brandName, url: biz.domain,
      logo: { '@type': 'ImageObject', url: resolveAbsoluteUrl(settings?.headerLogo, brand.fallbackLogo, biz.domain) },
    },
    ...(about.length > 0 ? { about } : {}),
    ...(mentions.length > 0 ? { mentions } : {}),
    ...(blog.tags && blog.tags.length > 0 ? { keywords: blog.tags.join(', ') } : {}),
    image: articleImages,
  };
}

export function buildCollectionJsonLd(input: {
  name: string; description: string; path: string;
  imageUrls?: Array<string | undefined>; settings?: SiteSettingsDto | null;
  type?: 'CollectionPage' | 'AboutPage' | 'ContactPage' | 'WebPage';
}) {
  const biz = resolveBusinessSettings(input.settings);
  const images = toAbsoluteImageList(input.imageUrls || [], biz.domain);
  return {
    '@context': 'https://schema.org',
    '@type': input.type || 'CollectionPage',
    name: input.name,
    description: input.description,
    url: resolveCanonicalUrl(input.path),
    about: { '@id': `${biz.domain}/#localbusiness` },
    ...(images.length > 0 ? { image: images } : {}),
  };
}

export function buildQuoteProductJsonLd(product: PublicQuoteProductDto) {
  const images = toAbsoluteImageList((product.images || []).map((img) => img.url), BUSINESS_SETTINGS.domain);
  const category = (product.categories || []).map((c) => c.name?.trim()).filter(Boolean).join(' > ');
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    url: resolveCanonicalUrl(`/quote/${product.slug}`),
    ...(product.description?.trim() ? { description: product.description.trim() } : {}),
    ...(product.brand?.name?.trim() ? { brand: { '@type': 'Brand', name: product.brand.name.trim() } } : {}),
    ...(product.model?.trim() ? { model: product.model.trim() } : {}),
    ...(product.mpn?.trim() ? { mpn: product.mpn.trim() } : {}),
    ...(category ? { category } : {}),
    ...(images.length > 0 ? { image: images } : {}),
  };
}

export { matchRelatedGuides } from './relatedServices';
