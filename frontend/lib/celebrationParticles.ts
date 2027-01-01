type ParticleKind = 'spark' | 'petal' | 'confetti' | 'sprinkle';

interface TrailPoint {
  x: number;
  y: number;
}

interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  age: number;
  life: number;
  rotation: number;
  spin: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  gravity: number;
  drag: number;
  trail: TrailPoint[];
}

export interface HeroAnchorBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

const FIREWORK_PALETTES = [
  ['#D97706', '#F59E0B', '#FBBF24', '#008cbb'],
  ['#006d91', '#008cbb', '#27bb36', '#F59E0B'],
  ['#D97706', '#E11D48', '#F59E0B', '#008cbb'],
] as const;

const PETAL_COLORS = ['#F59E0B', '#FB7185', '#FDBA74', '#FDA4AF'] as const;
const CONFETTI_COLORS = ['#008cbb', '#27bb36', '#F59E0B', '#F43F5E', '#6366F1'] as const;
const SPRINKLE_COLORS = ['#D97706', '#F59E0B', '#FBBF24'] as const;

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

function makeParticle(
  overrides: Partial<Particle> & Pick<Particle, 'kind' | 'x' | 'y' | 'vx' | 'vy' | 'size' | 'color' | 'life'>,
): Particle {
  return {
    alpha: 0.9,
    age: 0,
    rotation: rand(0, Math.PI * 2),
    spin: 0,
    swayAmp: 0,
    swayFreq: 0,
    phase: rand(0, Math.PI * 2),
    gravity: 20,
    drag: 0.99,
    trail: [],
    ...overrides,
  };
}

export class CelebrationParticleEngine {
  private particles: Particle[] = [];
  private readonly maxParticles: number;
  private emitCursor = 0;

  constructor(isMobile: boolean) {
    this.maxParticles = isMobile ? 82 : 138;
  }

  private push(p: Particle): void {
    if (this.particles.length >= this.maxParticles) this.particles.shift();
    this.particles.push(p);
  }

  /** Launches a refined firework burst radiating toward viewport corners. */
  launchFirework(originX: number, originY: number, paletteIdx: number, count: number): void {
    const palette = FIREWORK_PALETTES[paletteIdx % FIREWORK_PALETTES.length];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + rand(-0.14, 0.14);
      const speed = rand(115, 290);
      this.push(makeParticle({
        kind: 'spark',
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - rand(10, 45),
        size: rand(1.6, 2.7),
        color: pick(palette),
        alpha: 1,
        life: rand(1.15, 1.85),
        rotation: 0,
        gravity: 95,
        drag: 0.965,
      }));
    }
  }

  /** Emits corner-bound confetti, falling flower petals, and golden sprinkles from the hero perimeter. */
  spawnCelebrationStream(viewportW: number, viewportH: number, hero: HeroAnchorBounds, count: number): void {
    const heroCenterX = hero.left + hero.width * 0.5;
    const heroTopY = Math.max(40, hero.top + hero.height * 0.18);
    const wingMin = viewportW < 640 ? viewportW * 0.24 : viewportW * 0.18;
    const wingMax = viewportW * 0.44;

    for (let i = 0; i < count; i++) {
      this.emitCursor = (this.emitCursor + 1) % 6;
      const dir = i % 2 === 0 ? -1 : 1;

      if (this.emitCursor === 0 || this.emitCursor === 3) {
        const petalX = dir < 0 ? rand(viewportW * 0.03, viewportW * 0.3) : rand(viewportW * 0.7, viewportW * 0.97);
        this.push(makeParticle({
          kind: 'petal',
          x: petalX,
          y: rand(hero.top - 10, heroTopY + 30),
          vx: dir * rand(14, 52),
          vy: rand(36, 78),
          size: rand(4.5, 7.5),
          color: pick(PETAL_COLORS),
          alpha: 0.92,
          life: rand(2.6, 3.8),
          spin: rand(-2.1, 2.1),
          swayAmp: rand(14, 34),
          swayFreq: rand(1.8, 3.2),
          gravity: 16,
          drag: 0.992,
        }));
      } else if (this.emitCursor === 1 || this.emitCursor === 4) {
        this.push(makeParticle({
          kind: 'confetti',
          x: heroCenterX + dir * rand(wingMin, wingMax),
          y: heroTopY + rand(-10, 36),
          vx: dir * rand(45, 145),
          vy: rand(-55, 45),
          size: rand(5, 8),
          color: pick(CONFETTI_COLORS),
          life: rand(2.1, 3.2),
          spin: rand(-5, 5),
          swayAmp: rand(10, 22),
          swayFreq: rand(2.4, 4.0),
          gravity: 88,
          drag: 0.985,
        }));
      } else {
        const edgeX = dir < 0 ? rand(8, viewportW * 0.26) : rand(viewportW * 0.74, viewportW - 8);
        this.push(makeParticle({
          kind: 'sprinkle',
          x: edgeX,
          y: rand(52, Math.min(viewportH * 0.55, hero.top + hero.height + 60)),
          vx: dir * rand(12, 42),
          vy: rand(-18, 28),
          size: rand(1.4, 2.8),
          color: pick(SPRINKLE_COLORS),
          alpha: 0.85,
          life: rand(1.8, 2.9),
          spin: rand(-1.5, 1.5),
          swayAmp: rand(6, 14),
          swayFreq: rand(2.0, 3.4),
          gravity: 10,
        }));
      }
    }
  }

  step(dt: number, globalFade: number): void {
    const frameScale = dt * 60;
    const next: Particle[] = [];
    for (const p of this.particles) {
      p.age += dt;
      if (p.age >= p.life) continue;
      if (p.kind === 'spark') {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 5) p.trail.shift();
      }
      const dragFactor = Math.pow(p.drag, frameScale);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor + p.gravity * dt;
      const sway = p.swayAmp > 0 ? Math.sin(p.age * p.swayFreq + p.phase) * p.swayAmp * dt : 0;
      p.x += p.vx * dt + sway;
      p.y += p.vy * dt;
      p.rotation += p.spin * dt;
      const progress = p.age / p.life;
      const lifeFade = progress < 0.15 ? progress / 0.15 : 1 - Math.pow((progress - 0.15) / 0.85, 1.6);
      const shimmer = p.kind === 'sprinkle' ? 0.6 + 0.4 * Math.sin(p.age * 5 + p.phase) : 1;
      p.alpha = Math.max(0, Math.min(1, lifeFade * shimmer * globalFade));
      next.push(p);
    }
    this.particles = next;
  }

  render(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      if (p.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.kind === 'spark') {
        if (p.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(p.trail[0].x, p.trail[0].y);
          for (let i = 1; i < p.trail.length; i++) ctx.lineTo(p.trail[i].x, p.trail[i].y);
          ctx.lineTo(p.x, p.y);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size * 0.85;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'petal') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(Math.max(0.35, Math.abs(Math.cos(p.age * 2.3 + p.phase))), 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.quadraticCurveTo(p.size * 0.85, -p.size * 0.15, 0, p.size * 0.9);
        ctx.quadraticCurveTo(-p.size * 0.85, -p.size * 0.15, 0, -p.size);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(1, Math.max(0.28, Math.abs(Math.cos(p.age * 4.5 + p.phase))));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.55, -p.size * 0.3, p.size * 1.1, p.size * 0.6);
      } else {
        ctx.translate(p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  clear(): void {
    this.particles = [];
  }
}
