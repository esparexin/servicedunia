'use client';

import { useEffect, useState, type ReactNode } from 'react';
import type { PullDownBackPhase } from '@/hooks/usePullDownBack';
import { ArrowLeftIcon } from '@/components/ui/Icons';

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

function isTextEntryElement(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    return !NON_TEXT_INPUT_TYPES.has((el as HTMLInputElement).type.toLowerCase());
  }
  return false;
}

/**
 * Centralized mobile software-keyboard & text-focus detector.
 * Uses settled blur timing and max viewport baseline to prevent flicker while tabbing fields.
 */
export function useMobileKeyboardOpen(enabled = true): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return undefined;
    let blurTimer: number | undefined;
    let rafId: number | undefined;
    let maxHeight = window.innerHeight;

    const evaluate = () => {
      if (!window.matchMedia('(max-width: 767px)').matches) {
        maxHeight = window.innerHeight;
        setKeyboardOpen(false);
        return;
      }
      if (window.innerHeight > maxHeight) maxHeight = window.innerHeight;
      const vv = window.visualViewport;
      const shrunk = vv ? maxHeight - vv.height > 140 : false;
      setKeyboardOpen(shrunk || isTextEntryElement(document.activeElement));
    };

    const scheduleEval = () => {
      if (rafId !== undefined) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(evaluate);
    };

    const onFocusIn = () => {
      if (blurTimer !== undefined) {
        window.clearTimeout(blurTimer);
        blurTimer = undefined;
      }
      scheduleEval();
    };

    const onFocusOut = () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(scheduleEval, 120);
    };

    scheduleEval();
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    window.addEventListener('resize', scheduleEval);
    window.visualViewport?.addEventListener('resize', scheduleEval);
    return () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      if (rafId !== undefined) window.cancelAnimationFrame(rafId);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
      window.removeEventListener('resize', scheduleEval);
      window.visualViewport?.removeEventListener('resize', scheduleEval);
    };
  }, [enabled]);

  return enabled && keyboardOpen;
}

interface MobileActionBarProps {
  children: ReactNode;
  ariaLabel?: string;
  hideOnKeyboard?: boolean;
}

/** Sticky safe-area mobile CTA bar that steps aside cleanly while an on-screen keyboard is active. */
export function MobileActionBar({
  children,
  ariaLabel = 'Primary actions',
  hideOnKeyboard = true,
}: MobileActionBarProps) {
  const keyboardOpen = useMobileKeyboardOpen(hideOnKeyboard);
  if (hideOnKeyboard && keyboardOpen) return null;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={[
        'fixed inset-x-0 bottom-0 z-30 border-t border-[var(--brand-border)]',
        'bg-[var(--brand-surface)]/95 backdrop-blur',
        'pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))]',
        'pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom,0px))]',
        'shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden print:hidden',
      ].join(' ')}
    >
      <div className="mx-auto flex max-w-xl items-center gap-2">{children}</div>
    </div>
  );
}

/** Floating zero-CLS pull-to-back gesture feedback pill rendered only while actively pulling. */
export function PullToBackIndicator({ phase }: { phase: PullDownBackPhase }) {
  if (phase === 'idle') return null;
  const ready = phase === 'ready';
  return (
    <div
      aria-hidden="true"
      style={{ transform: 'translateY(var(--sd-pull-y, 0px))' }}
      className="pointer-events-none fixed inset-x-0 top-[calc(4.35rem+env(safe-area-inset-top,0px))] z-30 flex justify-center md:hidden"
    >
      <div
        className={[
          'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold shadow-sm backdrop-blur-sm transition-colors',
          ready
            ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
            : 'border-[var(--brand-border)] bg-white/95 text-[var(--brand-text)]',
        ].join(' ')}
      >
        <ArrowLeftIcon
          className={`h-3.5 w-3.5 shrink-0 transition-transform motion-reduce:transition-none ${ready ? 'rotate-0' : '-rotate-90'}`}
        />
        <span>{ready ? 'Release to go back' : 'Pull down to go back'}</span>
      </div>
    </div>
  );
}
