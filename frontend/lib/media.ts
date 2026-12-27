import { MEDIA_LIMITS, type GalleryImageDto } from '@servicedunia/contracts';

export const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/x-icon',
  'image/vnd.microsoft.icon',
]);

export function validateImageFile(
  file: File,
  maxBytes: number = MEDIA_LIMITS.MAX_UPLOAD_BYTES,
  allowedTypes: Set<string> = ALLOWED_IMAGE_TYPES,
): string | null {
  if (file.size > maxBytes) {
    return 'Image exceeds the 5 MB limit. Choose a smaller JPG, PNG, WebP, or ICO file.';
  }
  if (file.type && !allowedTypes.has(file.type)) {
    return 'Unsupported image format. Allowed: JPEG, PNG, WebP, ICO.';
  }
  return null;
}

export const GALLERY_ASPECT_CLASSES = {
  hero: 'aspect-[16/10]',
  feature: 'aspect-[16/10]',
  card: 'aspect-[4/3]',
} as const;

export type GalleryAspect = keyof typeof GALLERY_ASPECT_CLASSES;

/** Compute a stable CSS aspect-ratio from image dimensions so original proportions are preserved without cropping. */
export function resolveGalleryFrameStyle(
  images: Array<{ width?: number; height?: number }>,
  aspect: GalleryAspect = 'feature',
): { aspectRatio: string } {
  const fallback = aspect === 'card' ? 4 / 3 : 16 / 10;
  const first = images[0];
  if (!first?.width || !first?.height) return { aspectRatio: String(fallback) };
  const natural = first.width / first.height;
  const [minRatio, maxRatio] = images.length === 1 ? [0.65, 3.2] : [4 / 3, 16 / 9];
  const clamped = Math.max(minRatio, Math.min(maxRatio, natural));
  return { aspectRatio: String(Number(clamped.toFixed(3))) };
}

const CLOUDINARY_UPLOAD_RE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/i;

export function isCloudinaryUrl(url: string): boolean {
  return CLOUDINARY_UPLOAD_RE.test(url);
}

/** Build an optimized Cloudinary delivery URL with f_auto, q_auto, and responsive width clamping. */
export function buildCloudinaryUrl(rawUrl: string, width: number): string {
  const match = rawUrl.match(CLOUDINARY_UPLOAD_RE);
  if (!match) return rawUrl;
  const [, prefix, rest] = match;
  if (/^(?:[a-z]_[^/]+,)*f_auto/i.test(rest)) return rawUrl;
  return `${prefix}f_auto,q_auto,c_limit,w_${width}/${rest}`;
}

export function buildResponsiveImageProps(
  rawUrl: string,
  widths: number[] = [480, 768, 1200],
  sizes: string = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px',
) {
  if (!isCloudinaryUrl(rawUrl)) {
    return { src: rawUrl };
  }
  const sorted = [...widths].sort((a, b) => a - b);
  const largest = sorted[sorted.length - 1] || 1200;
  return {
    src: buildCloudinaryUrl(rawUrl, largest),
    srcSet: sorted.map((w) => `${buildCloudinaryUrl(rawUrl, w)} ${w}w`).join(', '),
    sizes,
  };
}

/** Normalize canonical gallery arrays with a controlled fallback for un-migrated legacy fields. */
export function resolveGalleryImages({
  images,
  legacyUrl,
  legacyAlt,
  fallbackAlt,
  resolveUrl = (v: string) => v,
}: {
  images?: GalleryImageDto[] | null;
  legacyUrl?: string;
  legacyAlt?: string;
  fallbackAlt: string;
  resolveUrl?: (path: string) => string;
}): GalleryImageDto[] {
  if (Array.isArray(images) && images.length > 0) {
    return [...images]
      .filter((item) => item && typeof item.secure_url === 'string' && item.secure_url.trim())
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((item, idx) => ({
        ...item,
        secure_url: resolveUrl(item.secure_url),
        alt: (item.alt || fallbackAlt).trim(),
        order: idx,
      }));
  }

  const cleanLegacy = (legacyUrl || '').trim();
  if (!cleanLegacy) return [];
  return [
    {
      secure_url: resolveUrl(cleanLegacy),
      alt: (legacyAlt || fallbackAlt).trim(),
      order: 0,
    },
  ];
}

/** Return the ordered primary image URL from canonical gallery items or a legacy fallback field. */
export function pickPrimaryImageUrl(
  images?: Array<{ secure_url?: string; order?: number }> | null,
  legacyUrl?: string,
): string | undefined {
  if (Array.isArray(images) && images.length > 0) {
    const ordered = images
      .filter((img) => img && typeof img.secure_url === 'string' && img.secure_url.trim())
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    if (ordered[0]?.secure_url) return ordered[0].secure_url.trim();
  }
  const clean = (legacyUrl || '').trim();
  return clean || undefined;
}
