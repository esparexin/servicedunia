'use client';

import { useRef, useState } from 'react';
import { useImageGallery } from '@/hooks/useImageGallery';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { QuoteProductThumb } from './QuoteProductThumb';

interface GalleryItem {
  url: string;
  altText: string;
}

/** Swipeable single-view product gallery with mouse drag, keyboard nav, and minimal bar indicators. */
export function QuoteProductGallery({ productName, images }: { productName: string; images: GalleryItem[] }) {
  const { trackRef, activeIndex, announcement, goToSlide, handleTrackScroll } = useImageGallery(images.length);
  const [zoomOpen, setZoomOpen] = useState(false);
  const dragRef = useRef<{ startX: number; scrollLeft: number; dragged: boolean } | null>(null);
  const multi = images.length > 1;
  const activeImg = images[activeIndex] || images[0] || null;

  return (
    <div data-gesture-ignore="true" className="relative aspect-[4/3] max-h-[340px] w-full overflow-hidden rounded-xl border border-[var(--brand-border)] bg-white sm:max-h-[400px] lg:aspect-[5/4] lg:max-h-[420px]">
      {images.length === 0 ? (
        <div className="flex h-full w-full items-center justify-center bg-slate-50/75 p-4">
          <QuoteProductThumb src={null} alt={productName} iconClassName="h-12 w-12 text-slate-300" />
        </div>
      ) : !multi ? (
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label={`Enlarge ${activeImg?.altText || productName}`}
          className="flex h-full w-full cursor-zoom-in items-center justify-center p-4"
        >
          <QuoteProductThumb src={activeImg?.url} alt={activeImg?.altText || productName} className="max-h-full w-auto object-contain" loading="eager" />
        </button>
      ) : (
        <>
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onPointerDown={(e) => {
              if (e.pointerType !== 'mouse' || !trackRef.current) return;
              dragRef.current = { startX: e.clientX, scrollLeft: trackRef.current.scrollLeft, dragged: false };
            }}
            onPointerMove={(e) => {
              const d = dragRef.current;
              const el = trackRef.current;
              if (!d || !el || e.buttons !== 1) return;
              const dx = e.clientX - d.startX;
              if (Math.abs(dx) > 6) d.dragged = true;
              el.scrollLeft = d.scrollLeft - dx;
            }}
            onPointerUp={() => {
              if (dragRef.current?.dragged) window.setTimeout(() => { dragRef.current = null; }, 0);
              else dragRef.current = null;
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') { e.preventDefault(); goToSlide(activeIndex + 1); }
              else if (e.key === 'ArrowLeft') { e.preventDefault(); goToSlide(activeIndex - 1); }
              else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setZoomOpen(true); }
            }}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label={`${productName} image gallery`}
            className="sd-gallery-track h-full w-full cursor-grab active:cursor-grabbing select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--brand-focus)]"
          >
            {images.map((img, idx) => (
              <figure key={`${img.url}-${idx}`} className="sd-gallery-slide flex h-full w-full items-center justify-center p-4 pb-8">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => { if (!dragRef.current?.dragged) setZoomOpen(true); }}
                  aria-label={`Enlarge ${img.altText || `${productName} image ${idx + 1}`}`}
                  className="flex h-full w-full cursor-zoom-in items-center justify-center"
                >
                  <QuoteProductThumb src={img.url} alt={img.altText || productName} className="max-h-full w-auto object-contain" loading={idx === 0 ? 'eager' : 'lazy'} />
                </button>
              </figure>
            ))}
          </div>

          <nav aria-label={`${productName} image selector`} className="absolute inset-x-0 bottom-2 z-10 flex items-center justify-center gap-1">
            {images.map((_, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Select image ${idx + 1}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={(e) => { e.stopPropagation(); goToSlide(idx); }}
                  className="sd-compact ![min-block-size:24px] ![min-inline-size:24px] inline-flex h-6 items-center justify-center px-1"
                >
                  <span className={`block h-1 rounded-full transition-all ${active ? 'w-7 bg-[var(--brand-primary)]' : 'w-4 bg-slate-300/90 hover:bg-slate-400'}`} />
                </button>
              );
            })}
          </nav>
        </>
      )}
      <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>

      {activeImg?.url && (
        <ModalDialog open={zoomOpen} onClose={() => setZoomOpen(false)} title={productName} maxWidthClass="max-w-3xl">
          <div className="flex items-center justify-center rounded-xl bg-slate-50 p-4 max-h-[75dvh]">
            <QuoteProductThumb src={activeImg.url} alt={activeImg.altText || productName} className="max-h-[65dvh] w-auto object-contain" />
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
