export interface SeasonalCelebrationConfig {
  readonly id: string;
  readonly timeZone: 'Asia/Kolkata';
  readonly activeDateIst: string;
  readonly startAtMs: number;
  readonly endAtMs: number;
  readonly durationMs: number;
  readonly transitionPhaseMs: number;
  readonly fadeStartMs: number;
  readonly reducedMotionDurationMs: number;
  readonly reducedMotionFadeStartMs: number;
  readonly sessionStorageKey: string;
  readonly fromYear: string;
  readonly toYear: string;
  readonly greeting: string;
}

export const NEW_YEAR_2027_EVENT: SeasonalCelebrationConfig = {
  id: 'new-year-2027',
  timeZone: 'Asia/Kolkata',
  activeDateIst: '2027-01-01',
  startAtMs: Date.parse('2027-01-01T00:00:00+05:30'),
  endAtMs: Date.parse('2027-01-02T00:00:00+05:30'),
  durationMs: 7400,
  transitionPhaseMs: 1650,
  fadeStartMs: 5900,
  reducedMotionDurationMs: 5000,
  reducedMotionFadeStartMs: 3900,
  sessionStorageKey: 'sd_ny2027_celebrated',
  fromYear: '2026',
  toYear: '2027',
  greeting: 'Happy New Year 2027',
} as const;

const IST_PARTS_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Formats a Date as YYYY-MM-DD in Asia/Kolkata regardless of browser locale or timezone. */
export function formatIstCalendarDate(date: Date): string {
  const parts = IST_PARTS_FORMATTER.formatToParts(date);
  let year = '';
  let month = '';
  let day = '';
  for (const part of parts) {
    if (part.type === 'year') year = part.value;
    else if (part.type === 'month') month = part.value;
    else if (part.type === 'day') day = part.value;
  }
  return `${year}-${month}-${day}`;
}

/** Returns true strictly within [2027-01-01 00:00:00 IST, 2027-01-02 00:00:00 IST). */
export function isSeasonalEventActive(
  event: SeasonalCelebrationConfig = NEW_YEAR_2027_EVENT,
  now: Date = new Date(),
): boolean {
  const nowMs = now.getTime();
  if (!Number.isFinite(nowMs)) return false;
  if (nowMs < event.startAtMs || nowMs >= event.endAtMs) return false;
  return formatIstCalendarDate(now) === event.activeDateIst;
}

/** Returns milliseconds remaining until automatic expiry, or 0 if already expired/inactive. */
export function msUntilSeasonalEventExpiry(
  event: SeasonalCelebrationConfig = NEW_YEAR_2027_EVENT,
  now: Date = new Date(),
): number {
  if (!isSeasonalEventActive(event, now)) return 0;
  return Math.max(0, event.endAtMs - now.getTime());
}

export function readSessionCelebrationPlayed(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function markSessionCelebrationPlayed(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, '1');
  } catch {
    // Ignore storage failures in restricted browsing modes.
  }
}
