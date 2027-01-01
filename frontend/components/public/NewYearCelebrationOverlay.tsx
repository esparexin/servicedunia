'use client';

import { useNewYearCelebration } from '@/hooks/useNewYearCelebration';
import { NEW_YEAR_2027_EVENT } from '@/lib/seasonalEvents';
import './new-year-celebration.css';

/**
 * Temporary New Year 2027 hero celebration overlay.
 * Renders nothing outside 1 Jan 2027 (Asia/Kolkata) or after completion.
 */
export function NewYearCelebrationOverlay() {
  const { phase, reducedMotion, runParticles, canvasRef, anchorRef } = useNewYearCelebration();

  if (phase === 'done') {
    return null;
  }

  if (phase === 'idle') {
    return <span ref={anchorRef} hidden aria-hidden="true" />;
  }

  const isFading = phase === 'fading';
  const showTransition = phase === 'transition' && !reducedMotion;
  const yearPrefix = NEW_YEAR_2027_EVENT.toYear.slice(0, 3);
  const oldDigit = NEW_YEAR_2027_EVENT.fromYear.slice(3);
  const newDigit = NEW_YEAR_2027_EVENT.toYear.slice(3);

  return (
    <div
      data-celebration-root="true"
      data-celebration-phase={phase}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      aria-hidden="true"
      className="pointer-events-none select-none"
    >
      <span ref={anchorRef} hidden />

      {!reducedMotion && (
        <div
          className={`absolute inset-0 sd-ny-lights sd-ny-lights-active ${isFading ? 'opacity-0' : 'opacity-100'}`}
        />
      )}

      <div
        className={`sd-ny-stage absolute inset-x-0 top-1.5 sm:top-3 z-10 flex items-center justify-center px-4 text-center ${
          isFading ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {showTransition ? (
          <p className="inline-flex items-baseline gap-0.5 text-sm sm:text-lg font-extrabold tracking-tight text-[var(--brand-text)]">
            <span>{yearPrefix}</span>
            <span className="sd-ny-digit-slot text-[#B45309]">
              <span className="sd-ny-digit-old">{oldDigit}</span>
              <span className="sd-ny-digit-new">{newDigit}</span>
            </span>
          </p>
        ) : (
          <p className="sd-ny-greeting inline-flex items-center gap-2.5 text-xs sm:text-base font-bold tracking-wide text-[var(--brand-primary)]">
            <span className="sd-ny-ornament" />
            <span>
              Happy New Year <span className="text-[#B45309] font-extrabold">{NEW_YEAR_2027_EVENT.toYear}</span>
            </span>
            <span className="sd-ny-ornament" />
          </p>
        )}
      </div>

      {runParticles && (
        <canvas
          ref={canvasRef}
          className="fixed inset-0 z-30 w-full h-full pointer-events-none"
        />
      )}
    </div>
  );
}
