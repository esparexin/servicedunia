'use client';

import { useState } from 'react';
import { resolveCanonicalQuoteBrand } from '@servicedunia/contracts';

interface QuoteBrandLogoProps {
  slug: string;
  name: string;
  className?: string;
}

/** Displays canonical SVG brand logo from `/brands/{slug}.svg` with clean text fallback. */
export function QuoteBrandLogo({ slug, name, className = 'h-6 w-auto max-w-[110px] object-contain' }: QuoteBrandLogoProps) {
  const [failedSlug, setFailedSlug] = useState<string | null>(null);
  const resolved = resolveCanonicalQuoteBrand(slug || name);
  const canonicalSlug = resolved.status === 'canonical' || resolved.status === 'alias' ? resolved.brand.slug : slug.trim().toLowerCase();

  if (!canonicalSlug || failedSlug === canonicalSlug) {
    return <span className="truncate text-xs font-medium text-[var(--brand-text)]">{name}</span>;
  }

  return (
    <img
      src={`/brands/${canonicalSlug}.svg`}
      alt={`${name} logo`}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSlug(canonicalSlug)}
      className={className}
    />
  );
}
