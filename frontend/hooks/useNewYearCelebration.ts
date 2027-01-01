'use client';

import { useEffect, useRef, useState } from 'react';
import { startCelebrationCanvasLoop } from '@/lib/celebrationLoop';
import {
  isSeasonalEventActive,
  markSessionCelebrationPlayed,
  msUntilSeasonalEventExpiry,
  NEW_YEAR_2027_EVENT,
  readSessionCelebrationPlayed,
} from '@/lib/seasonalEvents';

export type CelebrationPhase = 'idle' | 'transition' | 'greeting' | 'fading' | 'done';

interface CelebrationState {
  phase: CelebrationPhase;
  reducedMotion: boolean;
}

export function useNewYearCelebration() {
  const [state, setState] = useState<CelebrationState>({ phase: 'idle', reducedMotion: false });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const fadingRef = useRef(false);

  useEffect(() => {
    fadingRef.current = state.phase === 'fading';
  }, [state.phase]);

  useEffect(() => {
    const timers: number[] = [];
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

    const onMotionChange = (e: MediaQueryListEvent) => {
      setState((prev) => {
        if (prev.phase === 'done' || prev.phase === 'idle') return prev;
        return {
          phase: e.matches && prev.phase === 'transition' ? 'greeting' : prev.phase,
          reducedMotion: e.matches,
        };
      });
    };
    mq?.addEventListener?.('change', onMotionChange);

    timers.push(
      window.setTimeout(() => {
        const now = new Date();
        if (!isSeasonalEventActive(NEW_YEAR_2027_EVENT, now) || readSessionCelebrationPlayed(NEW_YEAR_2027_EVENT.sessionStorageKey)) {
          setState({ phase: 'done', reducedMotion: false });
          return;
        }

        const isReduced = Boolean(mq?.matches);
        const remainingMs = msUntilSeasonalEventExpiry(NEW_YEAR_2027_EVENT, now);
        const totalMs = Math.min(isReduced ? NEW_YEAR_2027_EVENT.reducedMotionDurationMs : NEW_YEAR_2027_EVENT.durationMs, remainingMs);
        const fadeStartMs = Math.min(
          isReduced ? NEW_YEAR_2027_EVENT.reducedMotionFadeStartMs : NEW_YEAR_2027_EVENT.fadeStartMs,
          Math.max(0, totalMs - 600),
        );

        if (totalMs < 400) {
          setState({ phase: 'done', reducedMotion: isReduced });
          return;
        }

        setState({ phase: isReduced ? 'greeting' : 'transition', reducedMotion: isReduced });
        timers.push(
          window.setTimeout(() => markSessionCelebrationPlayed(NEW_YEAR_2027_EVENT.sessionStorageKey), Math.min(700, totalMs - 100)),
        );
        if (!isReduced && totalMs > NEW_YEAR_2027_EVENT.transitionPhaseMs + 400) {
          timers.push(
            window.setTimeout(() => setState((p) => ({ ...p, phase: 'greeting' })), NEW_YEAR_2027_EVENT.transitionPhaseMs),
          );
        }
        timers.push(window.setTimeout(() => setState((p) => ({ ...p, phase: 'fading' })), fadeStartMs));
        timers.push(window.setTimeout(() => setState((p) => ({ ...p, phase: 'done' })), totalMs));
      }, 0),
    );

    return () => {
      for (const id of timers) window.clearTimeout(id);
      mq?.removeEventListener?.('change', onMotionChange);
    };
  }, []);

  const runParticles = !state.reducedMotion && (state.phase === 'transition' || state.phase === 'greeting' || state.phase === 'fading');

  useEffect(() => {
    if (!runParticles || !canvasRef.current) return;
    return startCelebrationCanvasLoop(canvasRef.current, anchorRef.current, () => fadingRef.current);
  }, [runParticles]);

  return {
    phase: state.phase,
    reducedMotion: state.reducedMotion,
    runParticles,
    canvasRef,
    anchorRef,
  };
}
