'use client';

import { createContext, useContext, useState } from 'react';
import { BUSINESS_SETTINGS, resolveBrandAssets, resolveBusinessSettings } from '@servicedunia/contracts';
import { resolveAssetUrl, type SiteSettings } from '@/lib/api';

const SiteSettingsContext = createContext<SiteSettings | undefined>(undefined);

export const SiteSettingsProvider = SiteSettingsContext.Provider;

/** Consume SSR-fetched SiteSettings without issuing extra client API requests. */
export function useSiteSettings(): SiteSettings | undefined {
  return useContext(SiteSettingsContext);
}

const SIZE_CLASSES = {
  xs: 'h-[18px] lg:h-6 max-w-[112px] lg:max-w-[144px]',
  sm: 'h-6 sm:h-7 max-w-[160px] sm:max-w-[180px]',
  md: 'h-7 sm:h-8 max-w-[175px] sm:max-w-[200px]',
  lg: 'h-8 sm:h-9 max-w-[200px] sm:max-w-[225px]',
} as const;

export interface BrandLogoProps {
  settings?: SiteSettings | null;
  variant?: 'header' | 'footer';
  size?: keyof typeof SIZE_CLASSES;
  alt?: string;
  lazy?: boolean;
  className?: string;
}

/**
 * Single authoritative ServiceDunia logo renderer powered by @servicedunia/contracts
 * `resolveBrandAssets(settings)`, preserving proportions and WebP/PNG fallback.
 */
export function BrandLogo({
  settings,
  variant = 'header',
  size = 'md',
  alt,
  lazy = false,
  className = '',
}: BrandLogoProps) {
  const contextSettings = useSiteSettings();
  const activeSettings = settings ?? contextSettings;
  const biz = resolveBusinessSettings(activeSettings);
  const brand = resolveBrandAssets(activeSettings);

  const rawCustomUrl =
    variant === 'footer'
      ? activeSettings?.footerLogo || activeSettings?.headerLogo
      : activeSettings?.headerLogo;
  const customSrc = rawCustomUrl ? resolveAssetUrl(rawCustomUrl) : '';
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const useCustom = Boolean(customSrc) && failedSrc !== customSrc;
  const imgSrc = useCustom ? customSrc : brand.fallbackLogo;
  const resolvedAlt =
    alt || `${biz.brandName || BUSINESS_SETTINGS.brandName} — Laptop, MacBook & Desktop Repair in ${biz.address.city}`;

  return (
    <picture>
      {!useCustom && <source type="image/webp" srcSet="/logo.webp" />}
      <img
        src={imgSrc}
        alt={resolvedAlt}
        width={200}
        height={32}
        loading={lazy ? 'lazy' : undefined}
        decoding="async"
        onError={() => useCustom && setFailedSrc(customSrc)}
        className={`w-auto object-contain ${SIZE_CLASSES[size]} ${className}`}
      />
    </picture>
  );
}
