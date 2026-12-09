import type { LevelInfo } from '@/types/task';

export const STORAGE_KEY = 'm3_daily_tasks_neet_v1';

export const LEVELS: LevelInfo[] = [
  { level: 1, name: 'Getting Started',  minDay: 0,   range: 'Day 1–6' },
  { level: 2, name: 'Building Habit',   minDay: 7,   range: 'Day 7–14' },
  { level: 3, name: 'Steady Pace',      minDay: 15,  range: 'Day 15–29' },
  { level: 4, name: 'Strong Routine',   minDay: 30,  range: 'Day 30–49' },
  { level: 5, name: 'Halfway Hero',     minDay: 50,  range: 'Day 50–74' },
  { level: 6, name: 'Exam Ready',       minDay: 75,  range: 'Day 75–99' },
  { level: 7, name: '100-Day Champion', minDay: 100, range: 'Day 100+' },
];

export function uid(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function getStudyDateKey(rolloverHour = 4, dateObj: Date = new Date()): string {
  const shifted = new Date(dateObj.getTime() - rolloverHour * 3600 * 1000);
  const y = shifted.getFullYear();
  const m = String(shifted.getMonth() + 1).padStart(2, '0');
  const d = String(shifted.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatReadableDate(dateKey: string): string {
  try {
    const dt = new Date(dateKey + 'T12:00:00');
    return dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  } catch {
    return dateKey;
  }
}

export function haptic(): void {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate(10);
    } catch {
      // ignore unsupported vibration errors
    }
  }
}

export function getCurrentLevel(streak: number): LevelInfo {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (streak >= lvl.minDay) current = lvl;
  }
  return current;
}
