'use client';

import { useEffect, useRef, type RefObject } from 'react';

const IGNORE_SELECTOR =
  'input, textarea, select, option, button, a, summary, [data-gesture-ignore="true"], [contenteditable="true"]';
const PULL_THRESHOLD_PX = 96;

/**
 * Triggers `onBack` on an intentional downward touch pull started when scrollTop <= 2.
 * Reused across full-screen Product Detail and Mobile Filter interfaces.
 */
export function usePullDownBack(
  containerRef: RefObject<HTMLElement | null>,
  onBack: () => void,
  enabled = true,
  getScrollTop?: () => number,
): void {
  const onBackRef = useRef(onBack);
  const getScrollTopRef = useRef(getScrollTop);
  useEffect(() => {
    onBackRef.current = onBack;
    getScrollTopRef.current = getScrollTop;
  }, [onBack, getScrollTop]);

  useEffect(() => {
    const el = containerRef.current;
    if (!enabled || !el || typeof window === 'undefined') return undefined;

    const readTop = () => (getScrollTopRef.current ? getScrollTopRef.current() : window.scrollY);
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let lastDeltaY = 0;

    const reset = () => {
      tracking = false;
      lastDeltaY = 0;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || readTop() > 2) return reset();
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(IGNORE_SELECTOR)) return reset();
      if (window.getSelection()?.toString()) return reset();
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastDeltaY = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1 || readTop() > 2) return reset();
      const dy = e.touches[0].clientY - startY;
      const dx = Math.abs(e.touches[0].clientX - startX);
      if (dy < -8 || (dx > 18 && dy <= dx * 1.4)) return reset();
      lastDeltaY = dy;
    };

    const onTouchEnd = () => {
      if (tracking && readTop() <= 2 && lastDeltaY >= PULL_THRESHOLD_PX && !window.getSelection()?.toString()) {
        reset();
        onBackRef.current();
        return;
      }
      reset();
    };

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    el.addEventListener('touchcancel', reset, { passive: true });
    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', reset);
    };
  }, [containerRef, enabled]);
}
