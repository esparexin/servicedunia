'use client';

import { useState } from 'react';
import { PhotoIcon } from '@/components/ui/Icons';

interface QuoteProductThumbProps {
  src?: string | null;
  alt: string;
  className?: string;
  iconClassName?: string;
  loading?: 'lazy' | 'eager';
}

/** Shared product thumbnail with centralized photo SVG fallback when missing or unreachable. */
export function QuoteProductThumb({
  src,
  alt,
  className = 'w-full h-full object-contain p-2.5',
  iconClassName = 'h-8 w-8 text-[var(--brand-border-strong)]',
  loading = 'lazy',
}: QuoteProductThumbProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (src && failedSrc !== src) {
    return (
      <img
        src={src}
        alt={alt}
        width={400}
        height={300}
        loading={loading}
        onError={() => setFailedSrc(src)}
        className={className}
      />
    );
  }

  return <PhotoIcon className={iconClassName} />;
}
