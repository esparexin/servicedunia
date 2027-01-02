'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

const IGNORE_SELECTOR =
  'input, textarea, select, option, button, a, summary, [data-gesture-ignore="true"], [contenteditable="true"]';
const PULL_ACTIVATE_PX = 22;
const PULL_THRESHOLD_PX = 96;

export type PullDownBackPhase = 'idle' | 'pulling' | 'ready';

/**
 * Triggers `onBack` on an intentional downward touch pull started when scrollTop <= 2.
 * Reused across full-screen Product Detail, Search, and Mobile Filter interfaces.
 */
export function usePullDownBack(
  containerRef: RefObject<HTMLElement | null>,
  onBack: () => void,
  enabled = true,
  getScrollTop?: () => number,
): { pullPhase: PullDownBackPhase } {
  const [pullPhase, setPullPhase] = useState<PullDownBackPhase>('idle');
  const phaseRef = useRef<PullDownBackPhase>('idle');
  const onBackRef = useRef(onBack);
  const getScrollTopRef = useRef(getScrollTop);
  useEffect(() => {
    onBackRef.current = onBack;
    getScrollTopRef.current = getScrollTop;
  }, [onBack, getScrollTop]);

  useEffect(() => {
    const el = containerRef.current;
    const isDocumentScroll = !getScrollTopRef.current;
    if (!enabled || !el || typeof window === 'undefined') {
      phaseRef.current = 'idle';
      return undefined;
    }

    if (isDocumentScroll) document.documentElement.classList.add('overscroll-y-contain');
    const readTop = () => (getScrollTopRef.current ? getScrollTopRef.current() : window.scrollY);
    let tracking = false;
    let startX = 0;
    let startY = 0;
    let lastDeltaY = 0;

    const setPhase = (next: PullDownBackPhase) => {
      if (phaseRef.current === next) return;
      phaseRef.current = next;
      setPullPhase(next);
    };

    const reset = () => {
      tracking = false;
      lastDeltaY = 0;
      setPhase('idle');
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || readTop() > 2) return reset();
      if (isDocumentScroll && document.querySelector('dialog[open]')) return reset();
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
      if (dy < -8 || (dx > 14 && dy <= dx * 1.6)) return reset();
      lastDeltaY = dy;
      if (dy >= PULL_THRESHOLD_PX) setPhase('ready');
      else if (dy >= PULL_ACTIVATE_PX) setPhase('pulling');
      else setPhase('idle');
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
      if (isDocumentScroll) document.documentElement.classList.remove('overscroll-y-contain');
      phaseRef.current = 'idle';
      setPullPhase('idle');
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', reset);
    };
  }, [containerRef, enabled]);

  return { pullPhase: enabled ? pullPhase : 'idle' };
}
