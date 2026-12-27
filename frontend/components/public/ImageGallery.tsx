import type { GalleryImageDto } from '@servicedunia/contracts';
import { resolveAssetUrl } from '@/lib/api';
import { buildResponsiveImageProps, GALLERY_ASPECT_CLASSES, type GalleryAspect } from '@/lib/media';
import { ImageGalleryInteractive } from './ImageGalleryInteractive';

/** Server-rendered accessible image gallery with progressive client enhancement for swipe and lightbox. */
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
  const aspectClass = GALLERY_ASPECT_CLASSES[aspect];

  return (
    <div
      role="region"
      aria-roledescription={multi ? 'carousel' : undefined}
      aria-label={label}
      className={`space-y-2.5 ${className}`}
    >
      <ImageGalleryInteractive images={images} label={label} aspectClass={aspectClass}>
        {images.map((img, idx) => {
          const imgProps = buildResponsiveImageProps(resolveAssetUrl(img.secure_url), [480, 768, 1200], sizes);
          const isHeroLcp = priorityFirst && idx === 0;
          const fetchPriority = isHeroLcp ? 'high' : priorityFirst && idx > 0 ? 'low' : undefined;
          return (
            <figure
              key={`${img.secure_url}-${idx}`}
              role={multi ? 'group' : undefined}
              aria-roledescription={multi ? 'slide' : undefined}
              aria-label={multi ? `${idx + 1} of ${images.length}` : undefined}
              className={multi ? 'sd-gallery-slide relative w-full h-full' : 'relative w-full h-full'}
            >
              <img
                {...imgProps}
                alt={img.alt}
                width={img.width || 1200}
                height={img.height || 750}
                loading={isHeroLcp ? 'eager' : 'lazy'}
                fetchPriority={fetchPriority}
                decoding="async"
                className="w-full h-full object-cover"
              />
            </figure>
          );
        })}
      </ImageGalleryInteractive>
    </div>
  );
}
