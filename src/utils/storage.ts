import type { AppState } from '@/types/task';
import { STORAGE_KEY, getStudyDateKey, uid } from './config';

export function createInitialState(): AppState {
  return {
    settings: {
      theme: 'dark',
      rolloverHour: 4,
      neetDate: '2027-05-02',
    },
    studyDateKey: getStudyDateKey(4),
    dayNumber: 1,
    streak: 0,
    fullDaysCount: 0,
    streakSavers: 0,
    todayAwarded: false,
    history: [],
    tasks: [
      { id: uid(), text: 'Solve 45 Physics MCQs', type: 'daily', category: 'Study', done: false, pendingDays: 0 },
      { id: uid(), text: 'Revise 1 Biology NCERT chapter', type: 'daily', category: 'Study', done: false, pendingDays: 0 },
      { id: uid(), text: 'Review past mock mistakes', type: 'daily', category: 'Study', done: false, pendingDays: 0 },
      { id: uid(), text: 'Daily workout', type: 'daily', category: 'Health', done: false, pendingDays: 0 },
      { id: uid(), text: 'Household & daily chores', type: 'daily', category: 'Home', done: false, pendingDays: 0 },
    ],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const defaults = createInitialState();
    return {
      ...defaults,
      ...parsed,
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
    };
  } catch (e) {
    console.error('Could not load saved data:', e);
    return createInitialState();
  }
}

export function saveState(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportBackup(state: AppState): void {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-tasks-backup-${state.studyDateKey}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseBackupFile(
  file: File,
  onSuccess: (restored: AppState) => void,
  onError: () => void
): void {
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(String(ev.target?.result || ''));
      if (!Array.isArray(data.tasks)) throw new Error('Invalid');
      const defaults = createInitialState();
      const restored: AppState = {
        ...defaults,
        ...data,
        settings: { ...defaults.settings, ...(data.settings || {}) },
      };
      onSuccess(restored);
    } catch {
      onError();
    }
  };
  reader.readAsText(file);
}
