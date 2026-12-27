'use client';

import { useRef } from 'react';

function ArrowSvg({ dir, sizeClass }: { dir: 'prev' | 'next'; sizeClass: string }) {
  return (
    <svg className={sizeClass} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.25} d={dir === 'prev' ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'} />
    </svg>
  );
}

/** Shared accessible Previous/Next gallery arrow overlay for inline and full-screen viewers. */
export function GalleryNavButtons({
  activeIndex,
  total,
  onSelect,
  variant = 'surface',
}: {
  activeIndex: number;
  total: number;
  onSelect: (index: number) => void;
  variant?: 'surface' | 'dark';
}) {
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  if (total <= 1) return null;

  const isDark = variant === 'dark';
  const containerClass = isDark
    ? 'hidden sm:flex absolute inset-x-4 top-1/2 -translate-y-1/2 justify-between pointer-events-none z-10'
    : 'hidden md:flex absolute inset-x-3 top-1/2 -translate-y-1/2 justify-between pointer-events-none z-10';
  const btnClass = isDark
    ? 'touch-manipulation pointer-events-auto min-w-[44px] min-h-[44px] rounded-full bg-slate-900/75 hover:bg-slate-900 text-white border border-white/20 inline-flex items-center justify-center disabled:opacity-35 transition-opacity'
    : [
        'touch-manipulation pointer-events-auto min-w-[44px] min-h-[44px] rounded-full',
        'bg-white/95 hover:bg-white text-[var(--brand-text)] border border-[var(--brand-border)]',
        'shadow-sm inline-flex items-center justify-center disabled:opacity-40 transition-opacity',
      ].join(' ');
  const iconSize = isDark ? 'w-6 h-6' : 'w-4 h-4';

  const handleStep = (targetIdx: number, oppositeRef: React.RefObject<HTMLButtonElement | null>) => {
    onSelect(targetIdx);
    if (targetIdx <= 0 || targetIdx >= total - 1) {
      requestAnimationFrame(() => oppositeRef.current?.focus());
    }
  };

  return (
    <div className={containerClass}>
      <button
        ref={prevRef}
        type="button"
        disabled={activeIndex === 0}
        onClick={() => handleStep(activeIndex - 1, nextRef)}
        aria-label="Previous image"
        className={btnClass}
      >
        <ArrowSvg dir="prev" sizeClass={iconSize} />
      </button>
      <button
        ref={nextRef}
        type="button"
        disabled={activeIndex >= total - 1}
        onClick={() => handleStep(activeIndex + 1, prevRef)}
        aria-label="Next image"
        className={btnClass}
      >
        <ArrowSvg dir="next" sizeClass={iconSize} />
      </button>
    </div>
  );
}
