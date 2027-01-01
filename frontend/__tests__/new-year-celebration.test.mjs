import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  formatIstCalendarDate,
  isSeasonalEventActive,
  msUntilSeasonalEventExpiry,
  NEW_YEAR_2027_EVENT,
} from '../lib/seasonalEvents.ts';

const FRONTEND_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

function readFrontend(relPath) {
  return fs.readFileSync(path.join(FRONTEND_ROOT, relPath), 'utf-8');
}

test('New Year 2027 celebration activates exclusively on 1 Jan 2027 IST and expires at 2 Jan 2027 00:00 IST', () => {
  assert.equal(NEW_YEAR_2027_EVENT.timeZone, 'Asia/Kolkata');
  assert.equal(NEW_YEAR_2027_EVENT.activeDateIst, '2027-01-01');
  assert.ok(NEW_YEAR_2027_EVENT.durationMs >= 6000 && NEW_YEAR_2027_EVENT.durationMs <= 8000);

  // 2026-12-31 23:59:59.999 IST
  const beforeMidnight = new Date('2026-12-31T23:59:59.999+05:30');
  assert.equal(formatIstCalendarDate(beforeMidnight), '2026-12-31');
  assert.equal(isSeasonalEventActive(NEW_YEAR_2027_EVENT, beforeMidnight), false);
  assert.equal(msUntilSeasonalEventExpiry(NEW_YEAR_2027_EVENT, beforeMidnight), 0);

  // Exact start: 2027-01-01 00:00:00.000 IST (2026-12-31T18:30:00.000Z)
  const exactStart = new Date('2026-12-31T18:30:00.000Z');
  assert.equal(formatIstCalendarDate(exactStart), '2027-01-01');
  assert.equal(isSeasonalEventActive(NEW_YEAR_2027_EVENT, exactStart), true);
  assert.equal(msUntilSeasonalEventExpiry(NEW_YEAR_2027_EVENT, exactStart), 24 * 60 * 60 * 1000);

  // Midday IST on 1 Jan 2027
  const middayIst = new Date('2027-01-01T14:15:00+05:30');
  assert.equal(isSeasonalEventActive(NEW_YEAR_2027_EVENT, middayIst), true);

  // 2 seconds before expiry on 1 Jan 2027
  const nearExpiry = new Date('2027-01-01T23:59:58.000+05:30');
  assert.equal(isSeasonalEventActive(NEW_YEAR_2027_EVENT, nearExpiry), true);
  assert.equal(msUntilSeasonalEventExpiry(NEW_YEAR_2027_EVENT, nearExpiry), 2000);

  // Exact expiry: 2027-01-02 00:00:00.000 IST (2027-01-01T18:30:00.000Z)
  const exactExpiry = new Date('2027-01-01T18:30:00.000Z');
  assert.equal(formatIstCalendarDate(exactExpiry), '2027-01-02');
  assert.equal(isSeasonalEventActive(NEW_YEAR_2027_EVENT, exactExpiry), false);
  assert.equal(msUntilSeasonalEventExpiry(NEW_YEAR_2027_EVENT, exactExpiry), 0);
});

test('NewYearCelebrationOverlay is isolated, non-blocking, accessible, and omits intrusive UI controls', () => {
  const hero = readFrontend('components/public/HeroBanner.tsx');
  const overlay = readFrontend('components/public/NewYearCelebrationOverlay.tsx');
  const hook = readFrontend('hooks/useNewYearCelebration.ts');
  const loop = readFrontend('lib/celebrationLoop.ts');
  const css = readFrontend('components/public/new-year-celebration.css');

  assert.ok(hero.includes('NewYearCelebrationOverlay'), 'HeroBanner must mount NewYearCelebrationOverlay');
  assert.ok(hero.includes('overflow-x-clip'), 'HeroBanner must prevent horizontal overflow');
  assert.ok(overlay.includes('pointer-events-none'), 'Celebration overlay must never block clicks or scrolling');
  assert.ok(overlay.includes('aria-hidden="true"'), 'Decorative celebration overlay must stay hidden from screen readers');
  assert.ok(!/<(?:button|a|dialog)\b/i.test(overlay), 'Overlay must not add buttons, links, banners, or dialogs');
  assert.ok(overlay.includes("if (phase === 'done') {\n    return null;\n  }"), 'Overlay must unmount decorative DOM after completion');

  assert.ok(hook.includes('prefers-reduced-motion: reduce'), 'Hook must respect prefers-reduced-motion');
  assert.ok(hook.includes('clearTimeout'), 'Hook must clear timers on cleanup');
  assert.ok(hook.includes('removeEventListener'), 'Hook must remove listeners on cleanup');
  assert.ok(hook.includes('readSessionCelebrationPlayed'), 'Hook must play once per browser session');
  assert.ok(loop.includes('cancelAnimationFrame'), 'Loop must cancel requestAnimationFrame on cleanup');
  assert.ok(loop.includes('removeEventListener'), 'Loop must remove resize/visibility listeners on cleanup');

  assert.ok(css.includes('prefers-reduced-motion: reduce'), 'CSS must honor reduced motion');
  assert.ok(css.includes('prefers-reduced-motion: no-preference'), 'CSS must gate motion animations behind no-preference');
});
