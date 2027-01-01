'use client';

import { useEffect, useRef, type RefObject } from 'react';

const IGNORE_SELECTOR =
  'input, textarea, select, option, button, a, summary, dialog, [data-gesture-ignore="true"], [contenteditable="true"]';
const PULL_THRESHOLD_PX = 96;

/**
 * Triggers `onBack` on an intentional downward touch pull started at the top of page scroll (`scrollY <= 2`).
 * Ignores ordinary scrolls, horizontal swipes, gallery interactions, inputs, and text selection.
 */
export function usePullDownBack(
  containerRef: RefObject<HTMLElement | null>,
  onBack: () => void,
  enabled = true,
): void {
  const onBackRef = useRef(onBack);
  useEffect(() => {
    onBackRef.current = onBack;
  }, [onBack]);

  useEffect(() => {
    const el = containerRef.current;
    if (!enabled || !el || typeof window === 'undefined') return undefined;

    let tracking = false;
    let startX = 0;
    let startY = 0;
    let lastDeltaY = 0;

    const reset = () => {
      tracking = false;
      lastDeltaY = 0;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || window.scrollY > 2) return reset();
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(IGNORE_SELECTOR)) return reset();
      if (window.getSelection()?.toString()) return reset();
      tracking = true;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastDeltaY = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!tracking || e.touches.length !== 1 || window.scrollY > 2) return reset();
      const dy = e.touches[0].clientY - startY;
      const dx = Math.abs(e.touches[0].clientX - startX);
      if (dy < -8 || (dx > 18 && dy <= dx * 1.4)) return reset();
      lastDeltaY = dy;
    };

    const onTouchEnd = () => {
      if (tracking && window.scrollY <= 2 && lastDeltaY >= PULL_THRESHOLD_PX && !window.getSelection()?.toString()) {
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
