'use client';

import type { GalleryImageDto } from '@servicedunia/contracts';
import { useImageGallery } from '@/hooks/useImageGallery';
import { resolveAssetUrl } from '@/lib/api';
import { buildResponsiveImageProps, GALLERY_ASPECT_CLASSES, type GalleryAspect } from '@/lib/media';
import { GalleryNavButtons } from './GalleryNavButtons';
import { ImageLightbox } from './ImageLightbox';

/** Centralized, accessible image gallery: static single image or swipeable multi-image viewer with lightbox. */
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
  const {
    trackRef,
    lightboxTrackRef,
    activeIndex,
    lightboxOpen,
    lightboxIndex,
    announcement,
    goToSlide,
    handleTrackScroll,
    openLightbox,
    closeLightbox,
    goToLightboxSlide,
    handleLightboxScroll,
  } = useImageGallery(images.length);

  if (images.length === 0) return null;

  const multi = images.length > 1;
  const aspectClass = GALLERY_ASPECT_CLASSES[aspect];

  return (
    <div className={`space-y-2.5 ${className}`}>
      <div
        role="region"
        aria-roledescription={multi ? 'carousel' : undefined}
        aria-label={label}
        className={`relative overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] ${aspectClass}`}
      >
        <GalleryNavButtons activeIndex={activeIndex} total={images.length} onSelect={goToSlide} variant="surface" />

        <div
          ref={trackRef}
          onScroll={multi ? handleTrackScroll : undefined}
          tabIndex={multi ? 0 : undefined}
          aria-label={multi ? `${label} slides` : undefined}
          className="sd-gallery-track w-full h-full"
        >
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
                className="sd-gallery-slide relative w-full h-full"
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
        </div>

        <button
          type="button"
          onClick={() => openLightbox(activeIndex)}
          aria-label={`View full-screen preview of ${images[activeIndex]?.alt || label}`}
          className={[
            'touch-manipulation absolute bottom-2.5 right-2.5 z-10 min-w-[44px] min-h-[44px] px-3 rounded-lg',
            'bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-semibold',
            'inline-flex items-center justify-center gap-1.5 backdrop-blur-xs transition-colors',
          ].join(' ')}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
          </svg>
          <span className="sr-only sm:not-sr-only">Expand</span>
        </button>

        {multi && (
          <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-xs font-semibold">
            {activeIndex + 1} / {images.length}
          </span>
        )}
      </div>

      {multi && (
        <nav aria-label={`${label} slide selector`} className="flex items-center justify-center gap-1.5">
          {images.map((img, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={`${img.secure_url}-dot-${idx}`}
                type="button"
                aria-label={`View image ${idx + 1} of ${images.length}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => goToSlide(idx)}
                className="touch-manipulation min-w-[24px] min-h-[24px] inline-flex items-center justify-center"
              >
                <span className={`block h-2 rounded-full transition-all ${active ? 'w-5 bg-[var(--brand-primary)]' : 'w-2 bg-slate-300 hover:bg-slate-400'}`} />
              </button>
            );
          })}
        </nav>
      )}

      <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>

      <ImageLightbox
        open={lightboxOpen}
        images={images}
        activeIndex={lightboxIndex}
        title={label}
        trackRef={lightboxTrackRef}
        onClose={closeLightbox}
        onSelect={goToLightboxSlide}
        onScroll={handleLightboxScroll}
      />
    </div>
  );
}
