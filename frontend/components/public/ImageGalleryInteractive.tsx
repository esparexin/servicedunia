'use client';

import dynamic from 'next/dynamic';
import { useRef, useState, type ReactNode } from 'react';
import type { GalleryImageDto } from '@servicedunia/contracts';
import { useImageGallery } from '@/hooks/useImageGallery';
import { GalleryDots, GalleryNavButtons } from './GalleryNavButtons';

const LazyImageLightbox = dynamic(
  () => import('./ImageLightbox').then((m) => m.ImageLightbox),
  { ssr: false },
);

function ExpandIcon({ label = 'Expand' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
      </svg>
      <span className="sr-only sm:not-sr-only">{label}</span>
    </span>
  );
}

/** Client-side interactive wrapper for SSR gallery slides: swipe, arrows, dots, tap-to-zoom, and lazy lightbox. */
export function ImageGalleryInteractive({
  images,
  label,
  aspectClass,
  children,
}: {
  images: GalleryImageDto[];
  label: string;
  aspectClass: string;
  children: ReactNode;
}) {
  const [lightboxMounted, setLightboxMounted] = useState(false);
  const pointerDownXRef = useRef<number | null>(null);
  const expandBtnRef = useRef<HTMLButtonElement>(null);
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
  const triggerLightbox = (idx: number) => {
    setLightboxMounted(true);
    openLightbox(idx);
  };

  const frameClass = `relative overflow-hidden sd-gallery-media border border-[var(--brand-border)] bg-[var(--brand-surface)] ${aspectClass}`;

  return (
    <>
      {!multi ? (
        <div className={frameClass}>
          <button
            type="button"
            onClick={() => triggerLightbox(0)}
            aria-label={`View full-screen preview of ${images[0]?.alt || label}`}
            className="touch-manipulation group relative block w-full h-full cursor-zoom-in text-left"
          >
            {children}
            <span
              className={[
                'pointer-events-none absolute bottom-2.5 right-2.5 z-10 min-w-[44px] min-h-[44px] px-3 rounded-lg',
                'bg-slate-900/75 group-hover:bg-slate-900 text-white text-xs font-semibold',
                'inline-flex items-center justify-center backdrop-blur-xs transition-colors',
              ].join(' ')}
            >
              <ExpandIcon />
            </span>
          </button>
        </div>
      ) : (
        <>
          <div className={frameClass}>
            <GalleryNavButtons activeIndex={activeIndex} total={images.length} onSelect={goToSlide} variant="surface" />
            <div
              ref={trackRef}
              onScroll={handleTrackScroll}
              onPointerDown={(e) => { pointerDownXRef.current = e.clientX; }}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('button, a')) return;
                const startX = pointerDownXRef.current;
                pointerDownXRef.current = null;
                if (startX !== null && Math.abs(e.clientX - startX) > 8) return;
                expandBtnRef.current?.focus();
                triggerLightbox(activeIndex);
              }}
              tabIndex={0}
              aria-label={`${label} slides`}
              className="sd-gallery-track w-full h-full cursor-zoom-in"
            >
              {children}
            </div>
            <button
              ref={expandBtnRef}
              type="button"
              onClick={() => triggerLightbox(activeIndex)}
              aria-label={`View full-screen preview of ${images[activeIndex]?.alt || label}`}
              className={[
                'touch-manipulation absolute bottom-2.5 right-2.5 z-10 min-w-[44px] min-h-[44px] px-3 rounded-lg',
                'bg-slate-900/75 hover:bg-slate-900 text-white text-xs font-semibold',
                'inline-flex items-center justify-center backdrop-blur-xs transition-colors',
              ].join(' ')}
            >
              <ExpandIcon />
            </button>
            <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 z-10 px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-xs font-semibold">
              {activeIndex + 1} / {images.length}
            </span>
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
