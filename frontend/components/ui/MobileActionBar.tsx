'use client';

import { useEffect, useState, type ReactNode } from 'react';

interface MobileActionBarProps {
  children: ReactNode;
  ariaLabel?: string;
}

/** Sticky safe-area mobile CTA bar that hides cleanly while an on-screen keyboard is open. */
export function MobileActionBar({ children, ariaLabel = 'Primary actions' }: MobileActionBarProps) {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv) return undefined;
    const baselineHeight = window.innerHeight;
    const sync = () => {
      const ratio = vv.height / Math.max(window.innerHeight, baselineHeight);
      const active = document.activeElement;
      const editingText =
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        active instanceof HTMLSelectElement;
      setKeyboardOpen(editingText && ratio < 0.78);
    };
    vv.addEventListener('resize', sync);
    window.addEventListener('focusin', sync);
    window.addEventListener('focusout', sync);
    return () => {
      vv.removeEventListener('resize', sync);
      window.removeEventListener('focusin', sync);
      window.removeEventListener('focusout', sync);
    };
  }, []);

  if (keyboardOpen) return null;

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--brand-border)] bg-[var(--brand-surface)]/95 backdrop-blur px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] shadow-[0_-4px_16px_rgba(15,23,42,0.06)] md:hidden print:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center gap-2">{children}</div>
    </div>
  );
}
