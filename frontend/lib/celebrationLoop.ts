import { CelebrationParticleEngine, type HeroAnchorBounds } from './celebrationParticles';

const FIREWORK_MARKS = [
  { at: 0.25, xRatio: 0.16, yRatio: 0.24, palette: 0 },
  { at: 1.15, xRatio: 0.84, yRatio: 0.22, palette: 1 },
  { at: 2.2, xRatio: 0.11, yRatio: 0.34, palette: 2 },
  { at: 3.3, xRatio: 0.89, yRatio: 0.32, palette: 0 },
] as const;

export function startCelebrationCanvasLoop(
  canvas: HTMLCanvasElement,
  anchorEl: HTMLElement | null,
  isFading: () => boolean,
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let heroBounds: HeroAnchorBounds = { left: 0, top: 64, width: vw, height: Math.min(340, vh * 0.42) };
  const engine = new CelebrationParticleEngine(vw < 640);

  const syncMetrics = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rect = anchorEl?.closest('section')?.getBoundingClientRect();
    if (rect) heroBounds = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
  };

  syncMetrics();
  window.addEventListener('resize', syncMetrics, { passive: true });
  const fired = new Set<number>();
  let rafId = 0;
  let startTs = 0;
  let lastTs = 0;
  let streamAccum = 0;
  let paused = document.hidden;

  const onVisibility = () => {
    paused = document.hidden;
    if (!paused) lastTs = performance.now();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const tick = (nowTs: number) => {
    if (!startTs) {
      startTs = nowTs;
      lastTs = nowTs;
    }
    if (!paused) {
      const dt = Math.min((nowTs - lastTs) / 1000, 0.05);
      lastTs = nowTs;
      const elapsed = (nowTs - startTs) / 1000;

      FIREWORK_MARKS.forEach((fw, idx) => {
        if (!fired.has(idx) && elapsed >= fw.at) {
          fired.add(idx);
          const y = Math.max(76, Math.min(vh * 0.45, heroBounds.top + heroBounds.height * fw.yRatio));
          engine.launchFirework(vw * fw.xRatio, y, fw.palette, vw < 640 ? 20 : 28);
        }
      });

      if (elapsed >= 0.2 && elapsed <= 4.9) {
        streamAccum += dt;
        if (streamAccum >= 0.18) {
          streamAccum = 0;
          engine.spawnCelebrationStream(vw, vh, heroBounds, vw < 640 ? 3 : 5);
        }
      }

      engine.step(dt, isFading() ? 0.65 : 1);
      ctx.clearRect(0, 0, vw, vh);
      engine.render(ctx);
    }
    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);
  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', syncMetrics);
    document.removeEventListener('visibilitychange', onVisibility);
    engine.clear();
    ctx.clearRect(0, 0, vw, vh);
  };
}
