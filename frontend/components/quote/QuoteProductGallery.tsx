'use client';

import { useState } from 'react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { QuoteProductThumb } from './QuoteProductThumb';

interface GalleryItem {
  url: string;
  altText: string;
}

export function QuoteProductGallery({ productName, images }: { productName: string; images: GalleryItem[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const current = images[activeIdx] || images[0] || null;

  return (
    <div data-gesture-ignore="true" className="space-y-2.5">
      <button
        type="button"
        onClick={() => current?.url && setZoomOpen(true)}
        aria-label={current?.url ? `Zoom image of ${productName}` : productName}
        disabled={!current?.url}
        className="w-full aspect-[4/3] sm:aspect-square bg-slate-50/75 border border-[var(--brand-border)] rounded-xl flex items-center justify-center overflow-hidden p-4 hover:border-[var(--brand-border-strong)] disabled:cursor-default"
      >
        <QuoteProductThumb src={current?.url} alt={current?.altText || productName} iconClassName="h-14 w-14 text-slate-300" />
      </button>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 touch-pan-x" role="group" aria-label="Product images">
          {images.map((img, idx) => (
            <button
              key={`${img.url}-${idx}`}
              type="button"
              aria-pressed={idx === activeIdx}
              aria-label={`View image ${idx + 1}`}
              onClick={() => setActiveIdx(idx)}
              className={`h-14 w-14 shrink-0 rounded-lg border bg-white p-1.5 ${
                idx === activeIdx ? 'border-[var(--brand-primary)] ring-2 ring-[var(--brand-primary)]/30' : 'border-[var(--brand-border)]'
              }`}
            >
              <QuoteProductThumb src={img.url} alt="" className="h-full w-full object-contain" iconClassName="h-5 w-5 text-slate-300 mx-auto" />
            </button>
          ))}
        </div>
      )}

      {current?.url && (
        <ModalDialog open={zoomOpen} onClose={() => setZoomOpen(false)} title={productName} maxWidthClass="max-w-3xl">
          <div className="flex items-center justify-center bg-[var(--brand-surface-subtle)] rounded-xl p-4 max-h-[75dvh]">
            <QuoteProductThumb src={current.url} alt={current.altText || productName} className="max-h-[65dvh] w-auto object-contain" />
          </div>
        </ModalDialog>
      )}
    </div>
  );
}
