'use client';

import dynamic from 'next/dynamic';
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { GalleryImageDto } from '@servicedunia/contracts';
import { useImageGallery } from '@/hooks/useImageGallery';
import { GalleryDots, GalleryNavButtons } from './GalleryNavButtons';

const LazyImageLightbox = dynamic(
  () => import('./ImageLightbox').then((m) => m.ImageLightbox),
  { ssr: false },
);

/** Minimal interactive wrapper for SSR gallery slides: direct tap-to-lightbox, native swipe, and desktop arrows. */
export function ImageGalleryInteractive({
  images,
  label,
  frameStyle,
  children,
}: {
  images: GalleryImageDto[];
  label: string;
  frameStyle: CSSProperties;
  children: ReactNode;
}) {
  const [lightboxMounted, setLightboxMounted] = useState(false);
  const pointerDownRef = useRef<{ x: number; scrollLeft: number } | null>(null);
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

  const multi = images.length > 1;
  const preloadLightbox = () => {
    if (!lightboxMounted) setLightboxMounted(true);
  };
  const triggerLightbox = (idx: number) => {
    if (!lightboxMounted) setLightboxMounted(true);
    openLightbox(idx);
  };

  const frameClass =
    'relative w-full max-h-[380px] sm:max-h-[460px] mx-auto overflow-hidden sd-gallery-media bg-[var(--brand-surface)] border border-[var(--brand-border)]';

  return (
    <>
      {!multi ? (
        <div className={frameClass} style={frameStyle}>
          <button
            type="button"
            onPointerEnter={preloadLightbox}
            onPointerDown={preloadLightbox}
            onTouchStart={preloadLightbox}
            onFocus={preloadLightbox}
            onClick={() => triggerLightbox(0)}
            aria-label={`View full-screen preview of ${images[0]?.alt || label}`}
            className="touch-manipulation block w-full h-full cursor-zoom-in"
          >
            {children}
          </button>
        </div>
      ) : (
        <>
          <div
            className={frameClass}
            style={frameStyle}
            onPointerEnter={preloadLightbox}
            onPointerDown={preloadLightbox}
            onTouchStart={preloadLightbox}
            onFocus={preloadLightbox}
          >
            <GalleryNavButtons activeIndex={activeIndex} total={images.length} onSelect={goToSlide} variant="surface" />
            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              onPointerDown={(e) => {
                pointerDownRef.current = { x: e.clientX, scrollLeft: trackRef.current?.scrollLeft ?? 0 };
              }}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, a')) return;
                const down = pointerDownRef.current;
                pointerDownRef.current = null;
                const movedX = down ? Math.abs(e.clientX - down.x) : 0;
                const scrolled = down && trackRef.current ? Math.abs(trackRef.current.scrollLeft - down.scrollLeft) : 0;
                if (movedX > 8 || scrolled > 4) return;
                triggerLightbox(activeIndex);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerLightbox(activeIndex);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  goToSlide(activeIndex - 1);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  goToSlide(activeIndex + 1);
                }
              }}
              tabIndex={0}
              aria-label={`${label} slides — press Enter to enlarge or arrow keys to browse`}
              className="sd-gallery-track w-full h-full cursor-zoom-in"
            >
              {children}
            </div>
          </div>
          <GalleryDots total={images.length} activeIndex={activeIndex} label={`${label} slide selector`} onSelect={goToSlide} />
          <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>
        </>
      )}

      {lightboxMounted && (
        <LazyImageLightbox
          open={lightboxOpen}
          images={images}
          activeIndex={lightboxIndex}
          title={label}
          trackRef={lightboxTrackRef}
          onClose={closeLightbox}
          onSelect={goToLightboxSlide}
          onScroll={handleLightboxScroll}
        />
      )}
    </>
  );
}
