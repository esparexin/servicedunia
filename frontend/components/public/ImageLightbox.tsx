'use client';

import { useEffect, useId, useRef, type RefObject } from 'react';
import type { GalleryImageDto } from '@servicedunia/contracts';
import { resolveAssetUrl } from '@/lib/api';
import { buildResponsiveImageProps } from '@/lib/media';
import { GalleryDots, GalleryNavButtons } from './GalleryNavButtons';

/** Accessible full-screen native top-layer lightbox with swipe gestures and keyboard navigation. */
export function ImageLightbox({
  open,
  images,
  activeIndex,
  title,
  trackRef,
  onClose,
  onSelect,
  onScroll,
}: {
  open: boolean;
  images: GalleryImageDto[];
  activeIndex: number;
  title: string;
  trackRef: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onSelect: (index: number) => void;
  onScroll: () => void;
}) {
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const multi = images.length > 1;
  const current = images[activeIndex] || images[0];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const track = trackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollTo({ left: activeIndex * track.clientWidth, behavior: 'auto' });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, activeIndex, trackRef]);

  useEffect(() => {
    if (!open || !multi) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); onSelect(activeIndex - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); onSelect(activeIndex + 1); }
      else if (e.key === 'Home') { e.preventDefault(); onSelect(0); }
      else if (e.key === 'End') { e.preventDefault(); onSelect(images.length - 1); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, multi, activeIndex, images.length, onSelect]);

  if (!current) return null;

  return (
    <dialog ref={dialogRef} aria-labelledby={headingId} onClose={onClose} className="sd-lightbox">
      {open && (
        <div className="flex flex-col h-full w-full">
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-white/10">
            <h1 id={headingId} className="text-sm sm:text-base leading-snug tracking-normal font-semibold text-white truncate flex items-center gap-2">
              <span className="truncate">{title}</span>
              {multi && <span className="text-xs text-slate-300 font-normal shrink-0">({activeIndex + 1} / {images.length})</span>}
            </h1>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close full-screen preview"
              className="touch-manipulation min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="relative flex-1 min-h-0 flex items-center">
            <GalleryNavButtons activeIndex={activeIndex} total={images.length} onSelect={onSelect} variant="dark" />
            <div
              ref={trackRef}
              onScroll={multi ? onScroll : undefined}
              tabIndex={0}
              aria-label={multi ? 'Swipe or use arrow keys to view images' : 'Full-screen image'}
              className="sd-gallery-track w-full h-full items-center"
            >
              {images.map((img, idx) => {
                const imgProps = buildResponsiveImageProps(resolveAssetUrl(img.secure_url), [768, 1200, 1600], '100vw');
                return (
                  <figure
                    key={`${img.secure_url}-${idx}`}
                    onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
                    className="sd-gallery-slide h-full flex items-center justify-center p-4 sm:p-8"
                  >
                    <img
                      {...imgProps}
                      alt={img.alt}
                      width={img.width || 1200}
                      height={img.height || 800}
                      loading={idx === activeIndex ? 'eager' : 'lazy'}
                      fetchPriority={idx === activeIndex ? 'high' : 'low'}
                      decoding="async"
                      className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg"
                    />
                  </figure>
                );
              })}
            </div>
          </div>

          <div className="px-4 sm:px-6 py-3 border-t border-white/10 space-y-2">
            <p className="text-xs sm:text-sm text-slate-200 text-center">{current.alt}</p>
            <GalleryDots
              total={images.length}
              activeIndex={activeIndex}
              label={`${title} full-screen slide selector`}
              onSelect={onSelect}
              variant="dark"
            />
            <p className="visually-hidden" role="status" aria-live="polite">
              {multi ? `Image ${activeIndex + 1} of ${images.length}: ${current.alt}` : ''}
            </p>
          </div>
        </div>
      )}
    </dialog>
  );
}
