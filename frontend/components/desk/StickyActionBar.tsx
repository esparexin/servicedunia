'use client';

import type { ReactNode } from 'react';

/**
 * Contextual sticky bottom CTA bar for mobile-first Service Desk workflows.
 * Renders only applicable actions without duplicating inline page buttons.
 */
export function StickyActionBar({ children, className = '' }: { children: ReactNode; className?: string }) {
  if (!children) return null;

  return (
    <div className={`fixed bottom-0 inset-x-0 z-30 border-t border-[var(--brand-border)] bg-white/95 backdrop-blur px-3 sm:px-6 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] no-print ${className}`}>
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-end gap-2">
        {children}
      </div>
    </div>
  );
}
