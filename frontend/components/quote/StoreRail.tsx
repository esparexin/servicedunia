'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

export function StoreRail({ children, label, full = false }: { children: ReactNode; label: string; full?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const id = useId();
  const controls = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    function sync() {
      if (!el || !controls.current) return;
      const max = el.scrollWidth - el.clientWidth;
      controls.current.hidden = max <= 1;
      const buttons = controls.current.querySelectorAll('button');
      buttons[0]?.setAttribute('aria-disabled', String(el.scrollLeft <= 1));
      buttons[1]?.setAttribute('aria-disabled', String(el.scrollLeft >= max - 1));
    }
    function announce() {
      if (!el || !status.current) return;
      const left = el.getBoundingClientRect().left;
      const index = Array.from(el.children).findIndex(child => child.getBoundingClientRect().left >= left - 1);
      if (index >= 0) status.current.textContent = `Item ${index + 1} of ${el.children.length}`;
    }
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    sync();
    el.addEventListener('scroll', sync, { passive: true });
    el.addEventListener('scrollend', announce);
    return () => {
      observer.disconnect();
      el.removeEventListener('scroll', sync);
      el.removeEventListener('scrollend', announce);
    };
  }, [children]);
  function move(direction: number) {
    const el = track.current;
    if (!el) return;
    const step = el.firstElementChild?.getBoundingClientRect().width || el.clientWidth;
    el.scrollBy({ left: direction * (step + parseFloat(getComputedStyle(el).columnGap)) });
  }
  return (
    <section aria-label={label} aria-roledescription="carousel" className="relative min-w-0">
      <div id={id} ref={track} tabIndex={0} data-gesture-ignore="true" data-gesture-allow-y="true" aria-label={label} role="group"
        className={`flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth
          rounded-xl pb-2 [scrollbar-width:thin] [&>*]:shrink-0 [&>*]:snap-start
          ${full ? '[&>*]:w-full' : '[&>*]:w-[clamp(10rem,45%,14rem)]'}`}>
        {children}
      </div>
      <span role="status" className="sr-only" ref={status} />
      <div ref={controls} hidden className="absolute inset-x-0 top-1/2 -translate-y-1/2 pointer-events-none">
        <div className="flex justify-between">
        {[-1, 1].map(direction => (
          <button type="button" key={direction} aria-controls={id} onClick={() => move(direction)}
            aria-label={direction < 0 ? 'Previous item' : 'Next item'}
            className="pointer-events-auto aria-disabled:invisible grid size-11 place-items-center rounded-full border border-[var(--brand-border)] bg-white text-xl text-[var(--brand-primary)] shadow-sm hover:bg-[var(--brand-primary-light)]">
            {direction < 0 ? '‹' : '›'}
          </button>
        ))}
        </div>
      </div>
    </section>
  );
}
