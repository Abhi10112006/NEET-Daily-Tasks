import type { AppState } from '@/types/task';
import { STORAGE_KEY, evaluateUnlockedBadges, getStudyDateKey, uid } from './config';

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
    bestStreak: 0,
    fullDaysCount: 0,
    streakSavers: 0,
    todayAwarded: false,
    xp: 0,
    tasksCompletedTotal: 0,
    studyTasksCompleted: 0,
    examCountdownClear: false,
    unlockedBadgeIds: [],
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

function hydrateState(parsed: Partial<AppState>): AppState {
  const defaults = createInitialState();
  const fullDaysCount = typeof parsed.fullDaysCount === 'number' ? parsed.fullDaysCount : 0;
  const streak = typeof parsed.streak === 'number' ? parsed.streak : 0;
  const bestStreak = Math.max(
    typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    streak
  );
  // Gracefully backfill XP for users upgrading from an earlier schema version
  const inferredXp = fullDaysCount * 200;
  const xp = typeof parsed.xp === 'number' ? parsed.xp : inferredXp;
  const tasks = Array.isArray(parsed.tasks) ? parsed.tasks : defaults.tasks;
  const doneCountNow = tasks.filter((t) => t.done).length;
  const tasksCompletedTotal =
    typeof parsed.tasksCompletedTotal === 'number'
      ? parsed.tasksCompletedTotal
      : Math.max(doneCountNow, fullDaysCount * 5);
  const studyTasksCompleted =
    typeof parsed.studyTasksCompleted === 'number'
      ? parsed.studyTasksCompleted
      : Math.max(
          tasks.filter((t) => t.done && t.category === 'Study').length,
          fullDaysCount * 3
        );

  const merged: AppState = {
    ...defaults,
    ...parsed,
    settings: { ...defaults.settings, ...(parsed.settings || {}) },
    streak,
    bestStreak,
    fullDaysCount,
    xp,
    tasksCompletedTotal,
    studyTasksCompleted,
    examCountdownClear: Boolean(parsed.examCountdownClear),
    unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds) ? parsed.unlockedBadgeIds : [],
    history: Array.isArray(parsed.history) ? parsed.history : [],
    tasks,
  };

  const { allUnlockedIds } = evaluateUnlockedBadges(merged);
  return { ...merged, unlockedBadgeIds: allUnlockedIds };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return hydrateState(parsed);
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
      const data = JSON.parse(String(ev.target?.result || '')) as Partial<AppState>;
      if (!Array.isArray(data.tasks)) throw new Error('Invalid');
      onSuccess(hydrateState(data));
    } catch {
      onError();
    }
  };
  reader.readAsText(file);
}
