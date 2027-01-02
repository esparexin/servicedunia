'use client';

import { buildResponsiveImageProps } from '@/lib/media';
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
        {...buildResponsiveImageProps(src, [160, 320, 480, 768, 1200],
          loading === 'eager' ? '(max-width: 768px) 100vw, 600px' : '(max-width: 640px) 48vw, 250px')}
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
