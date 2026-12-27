import type { GalleryImageDto } from '@servicedunia/contracts';
import { resolveAssetUrl } from '@/lib/api';
import { buildResponsiveImageProps, resolveGalleryFrameStyle, type GalleryAspect } from '@/lib/media';
import { ImageGalleryInteractive } from './ImageGalleryInteractive';

/** Server-rendered aspect-ratio-aware gallery with progressive client enhancement for swipe and lightbox. */
export function ImageGallery({
  images,
  label,
  aspect = 'feature',
  sizes = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 560px',
  priorityFirst = false,
  className = '',
}: {
  images: GalleryImageDto[];
  label: string;
  aspect?: GalleryAspect;
  sizes?: string;
  priorityFirst?: boolean;
  className?: string;
}) {
  if (images.length === 0) return null;

  const multi = images.length > 1;
  const frameStyle = resolveGalleryFrameStyle(images, aspect);

  const slides = images.map((img, idx) => {
    const imgProps = buildResponsiveImageProps(resolveAssetUrl(img.secure_url), [480, 768, 1200], sizes);
    const isHeroLcp = priorityFirst && idx === 0;
    const fetchPriority = isHeroLcp ? 'high' : priorityFirst && idx > 0 ? 'low' : undefined;
    const imageEl = (
      <img
        {...imgProps}
        alt={img.alt}
        width={img.width || 1200}
        height={img.height || 750}
        loading={isHeroLcp ? 'eager' : 'lazy'}
        fetchPriority={fetchPriority}
        decoding="async"
        className="w-full h-full object-contain"
      />
    );

    if (!multi) return imageEl;

    return (
      <figure
        key={`${img.secure_url}-${idx}`}
        role="group"
        aria-roledescription="slide"
        aria-label={`${idx + 1} of ${images.length}`}
        className="sd-gallery-slide relative w-full h-full flex items-center justify-center"
      >
        {imageEl}
      </figure>
    );
  });

  return (
    <div
      role="region"
      aria-roledescription={multi ? 'carousel' : undefined}
      aria-label={label}
      className={`space-y-2 ${className}`}
    >
      {multi ? (
        <ImageGalleryInteractive images={images} label={label} frameStyle={frameStyle}>
          {slides}
        </ImageGalleryInteractive>
      ) : (
        <figure className="w-full">
          <ImageGalleryInteractive images={images} label={label} frameStyle={frameStyle}>
            {slides[0]}
          </ImageGalleryInteractive>
        </figure>
      )}
    </div>
  );
}
