'use client';

import { useCallback, useEffect, useRef } from 'react';

interface ScrollLockSnapshot {
  scrollX: number;
  scrollY: number;
  htmlOverflow: string;
  htmlOverscroll: string;
  bodyOverflow: string;
  bodyOverscroll: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyRight: string;
  bodyPaddingRight: string;
  usedFixedBody: boolean;
}

let activeLockCount = 0;
let lockSnapshot: ScrollLockSnapshot | null = null;
let lastTouchY = 0;

function findScrollableAncestor(target: EventTarget | null, root: HTMLElement | null): HTMLElement | null {
  let node = target instanceof HTMLElement ? target : null;
  while (node && root && root.contains(node)) {
    const oy = window.getComputedStyle(node).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 1) return node;
    if (node === root) break;
    node = node.parentElement;
  }
  return null;
}

function acquirePageScrollLock(dialog: HTMLDialogElement) {
  if (activeLockCount === 0 && typeof window !== 'undefined') {
    const html = document.documentElement;
    const body = document.body;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;
    const scrollbarW = Math.max(0, window.innerWidth - html.clientWidth);
    const usedFixedBody = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches;
    lockSnapshot = {
      scrollX, scrollY,
      htmlOverflow: html.style.overflow, htmlOverscroll: html.style.overscrollBehavior,
      bodyOverflow: body.style.overflow, bodyOverscroll: body.style.overscrollBehavior,
      bodyPosition: body.style.position, bodyTop: body.style.top,
      bodyLeft: body.style.left, bodyRight: body.style.right, bodyPaddingRight: body.style.paddingRight,
      usedFixedBody,
    };
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';
    if (usedFixedBody) {
      body.style.position = 'fixed';
      body.style.top = `-${scrollY}px`;
      body.style.left = '0';
      body.style.right = '0';
    } else if (scrollbarW > 0) {
      const basePad = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${basePad + scrollbarW}px`;
    }
  }
  activeLockCount += 1;
  const onTouchStart = (e: TouchEvent) => { lastTouchY = e.touches[0]?.clientY ?? 0; };
  const onTouchMove = (e: TouchEvent) => {
    const scroller = findScrollableAncestor(e.target, dialog);
    if (!scroller) { e.preventDefault(); return; }
    const y = e.touches[0]?.clientY ?? lastTouchY;
    const delta = y - lastTouchY;
    lastTouchY = y;
    const atTop = scroller.scrollTop <= 0 && delta > 0;
    const atBottom = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1 && delta < 0;
    if (atTop || atBottom) e.preventDefault();
  };
  document.addEventListener('touchstart', onTouchStart, { passive: true });
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  return () => {
    document.removeEventListener('touchstart', onTouchStart);
    document.removeEventListener('touchmove', onTouchMove);
    activeLockCount = Math.max(0, activeLockCount - 1);
    if (activeLockCount === 0 && lockSnapshot) {
      const s = lockSnapshot;
      lockSnapshot = null;
      const html = document.documentElement;
      const body = document.body;
      html.style.overflow = s.htmlOverflow;
      html.style.overscrollBehavior = s.htmlOverscroll;
      body.style.overflow = s.bodyOverflow;
      body.style.overscrollBehavior = s.bodyOverscroll;
      body.style.position = s.bodyPosition;
      body.style.top = s.bodyTop;
      body.style.left = s.bodyLeft;
      body.style.right = s.bodyRight;
      body.style.paddingRight = s.bodyPaddingRight;
      if (s.usedFixedBody || window.scrollX !== s.scrollX || window.scrollY !== s.scrollY) {
        window.scrollTo({ top: s.scrollY, left: s.scrollX, behavior: 'instant' });
      }
    }
  };
}

/** Synchronize a React open boolean with a native top-layer `<dialog>` and centralized page scroll lock. */
export function useModalDialog(open: boolean, onClose: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return undefined;
    if (!open) {
      if (dialog.open) dialog.close();
      return undefined;
    }
    const releaseLock = acquirePageScrollLock(dialog);
    if (!dialog.open) dialog.showModal();
    return () => {
      releaseLock();
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const handleClose = useCallback(() => { onClose(); }, [onClose]);

  const handleBackdropPointerDown = useCallback((event: React.PointerEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) dialogRef.current?.close();
  }, []);

  return { dialogRef, handleClose, handleBackdropPointerDown };
}
