'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';

const IGNORE_SELECTOR =
  'input, textarea, select, option, [contenteditable="true"], [data-gesture-ignore="true"]:not([data-gesture-allow-y="true"])';
const PULL_ACTIVATE_PX = 16;
const PULL_THRESHOLD_PX = 72;

export type PullDownBackPhase = 'idle' | 'pulling' | 'ready';

type GestureMode = 'idle' | 'pending' | 'active' | 'cancelled';

function toggleDocumentOverscroll(active: boolean): void {
  const method = active ? 'add' : 'remove';
  document.documentElement.classList[method]('overscroll-y-contain');
  document.body.classList[method]('overscroll-y-contain');
}

function hasScrolledVerticalAncestor(target: Element | null, boundary: HTMLElement): boolean {
  let node: Element | null = target;
  while (node && node !== boundary && node !== document.documentElement) {
    if (node instanceof HTMLElement && node.scrollTop > 2 && node.scrollHeight > node.clientHeight + 2) {
      const oy = window.getComputedStyle(node).overflowY;
      if (oy === 'auto' || oy === 'scroll') return true;
    }
    node = node.parentElement;
  }
  return false;
}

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

    const listenTarget: HTMLElement = isDocumentScroll ? el.closest('main') || el : el;
    const cssTarget = isDocumentScroll ? document.documentElement : el;
    if (isDocumentScroll) toggleDocumentOverscroll(true);
    const readTop = () => (getScrollTopRef.current ? getScrollTopRef.current() : window.scrollY);
    let mode: GestureMode = 'idle';
    let allowY = false;
    let startX = 0;
    let startY = 0;
    let lastDeltaY = 0;
    let suppressClickUntil = 0;
    let rafId: number | null = null;

    const writePullVar = (px: number) => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => { cssTarget.style.setProperty('--sd-pull-y', `${px}px`); rafId = null; });
    };
    const setPhase = (next: PullDownBackPhase) => {
      if (phaseRef.current !== next) { phaseRef.current = next; setPullPhase(next); }
    };
    const reset = () => { mode = 'idle'; allowY = false; lastDeltaY = 0; writePullVar(0); setPhase('idle'); };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || readTop() > 2) return reset();
      if (isDocumentScroll && document.querySelector('dialog[open]')) return reset();
      const target = e.target instanceof Element ? e.target : null;
      if (target?.closest(IGNORE_SELECTOR) || hasScrolledVerticalAncestor(target, listenTarget)) return reset();
      if (window.getSelection()?.toString()) return reset();
      mode = 'pending';
      allowY = Boolean(target?.closest('[data-gesture-allow-y="true"]'));
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      lastDeltaY = 0;
    };

    const onTouchMove = (e: TouchEvent) => {
      if ((mode !== 'pending' && mode !== 'active') || e.touches.length !== 1) return;
      const dy = e.touches[0].clientY - startY;
      const dx = Math.abs(e.touches[0].clientX - startX);
      const ratio = allowY ? 1.4 : 1.15;
      if (mode === 'pending') {
        if (readTop() > 2 || dy < -4 || (dx > 6 && dy <= dx * ratio)) { mode = 'cancelled'; return; }
        if (dy < (allowY ? 4 : 2) || dy <= dx * ratio) return;
        mode = 'active';
      }
      if (dy < 0) return reset();
      if (e.cancelable) e.preventDefault();
      lastDeltaY = dy;
      writePullVar(Math.min(28, Math.round(dy * 0.32)));
      setPhase(dy >= PULL_THRESHOLD_PX ? 'ready' : dy >= PULL_ACTIVATE_PX ? 'pulling' : 'idle');
    };

    const onTouchEnd = () => {
      const triggered = mode === 'active' && lastDeltaY >= PULL_THRESHOLD_PX && !window.getSelection()?.toString();
      if (mode === 'active' && lastDeltaY >= PULL_ACTIVATE_PX) suppressClickUntil = Date.now() + 250;
      reset();
      if (triggered) onBackRef.current();
    };

    const onClickCapture = (e: MouseEvent) => {
      if (Date.now() <= suppressClickUntil) { e.preventDefault(); e.stopPropagation(); }
    };

    const ac = new AbortController();
    const { signal } = ac;
    listenTarget.addEventListener('touchstart', onTouchStart, { passive: true, signal });
    listenTarget.addEventListener('touchmove', onTouchMove, { passive: false, signal });
    listenTarget.addEventListener('touchend', onTouchEnd, { passive: true, signal });
    listenTarget.addEventListener('touchcancel', reset, { passive: true, signal });
    listenTarget.addEventListener('click', onClickCapture, { capture: true, signal });
    return () => {
      ac.abort();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      cssTarget.style.removeProperty('--sd-pull-y');
      if (isDocumentScroll) toggleDocumentOverscroll(false);
      phaseRef.current = 'idle';
      setPullPhase('idle');
    };
  }, [containerRef, enabled]);

  return { pullPhase: enabled ? pullPhase : 'idle' };
}
