import type { GalleryImageDto } from '@servicedunia/contracts';
import { resolveAssetUrl } from '@/lib/api';
import { buildResponsiveImageProps, resolveGalleryImages } from '@/lib/media';

/** Lightweight responsive single-image thumbnail for category, service, and guide cards (zero client JS). */
export function CardMediaThumb({
  images,
  legacyUrl,
  legacyAlt,
  fallbackAlt,
  sizes,
  widths = [320, 480],
  containerClass = 'aspect-[4/3] w-full overflow-hidden rounded-lg bg-[var(--brand-bg)] border border-[var(--brand-border)]/70',
}: {
  images?: GalleryImageDto[] | null;
  legacyUrl?: string;
  legacyAlt?: string;
  fallbackAlt: string;
  sizes: string;
  widths?: number[];
  containerClass?: string;
}) {
  const thumb = resolveGalleryImages({
    images,
    legacyUrl,
    legacyAlt,
    fallbackAlt,
    resolveUrl: resolveAssetUrl,
  })[0];
  if (!thumb) return null;

  const imgProps = buildResponsiveImageProps(thumb.secure_url, widths, sizes);
  return (
    <div className={containerClass}>
      <img
        {...imgProps}
        alt={thumb.alt}
        width={thumb.width || 640}
        height={thumb.height || 480}
        loading="lazy"
        decoding="async"
        className="w-full h-full object-contain"
      />
    </div>
  );
}
