'use client';

import { useId, useRef, type ReactNode } from 'react';

export function StoreRail({ children, label, full = false }: { children: ReactNode; label: string; full?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  function move(direction: number) {
    const el = track.current;
    if (!el) return;
    const step = el.firstElementChild?.getBoundingClientRect().width || el.clientWidth;
    el.scrollBy({ left: direction * (step + parseFloat(getComputedStyle(el).columnGap)) });
  }
  return (
    <section aria-label={label} aria-roledescription="carousel" className="relative min-w-0">
      <div id={id} ref={track} tabIndex={0} data-gesture-ignore="true" aria-label={label} role="group"
        className={`flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth
          rounded-xl pb-2 [scrollbar-width:thin] [&>*]:shrink-0 [&>*]:snap-start
          ${full ? '[&>*]:w-full' : '[&>*]:w-[clamp(10rem,45%,14rem)]'}`}>
        {children}
      </div>
      <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between pointer-events-none">
        {[-1, 1].map(direction => (
          <button type="button" key={direction} aria-controls={id} onClick={() => move(direction)}
            aria-label={direction < 0 ? 'Previous item' : 'Next item'}
            className="pointer-events-auto grid size-11 place-items-center rounded-full border border-[var(--brand-border)] bg-white text-xl text-[var(--brand-primary)] shadow-sm hover:bg-[var(--brand-primary-light)]">
            {direction < 0 ? '‹' : '›'}
          </button>
        ))}
      </div>
    </section>
  );
}
