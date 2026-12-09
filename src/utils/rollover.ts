import type { AppState, DayStatus, Task } from '@/types/task';
import { getStudyDateKey } from './config';

export interface RolloverResult {
  nextState: AppState;
  changed: boolean;
  message?: string;
}

export function applyRolloverIfNeeded(state: AppState): RolloverResult {
  const todayKey = getStudyDateKey(state.settings.rolloverHour);

  // Sanitize any future date left over from earlier testing without wiping tasks or streak
  if (state.studyDateKey > todayKey) {
    return {
      changed: true,
      nextState: {
        ...state,
        studyDateKey: todayKey,
      },
    };
  }

  if (todayKey <= state.studyDateKey) {
    return { nextState: state, changed: false };
  }

  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.done).length;
  let status: DayStatus = 'missed';
  let streak = state.streak;
  let fullDaysCount = state.fullDaysCount;
  let streakSavers = state.streakSavers;
  let message: string | undefined;

  if (total > 0 && doneCount === total) {
    status = 'done';
    if (!state.todayAwarded) {
      streak += 1;
      fullDaysCount += 1;
      if (fullDaysCount % 14 === 0) {
        streakSavers += 1;
      }
    }
  } else if (total > 0) {
    if (streakSavers > 0 && streak > 0) {
      streakSavers -= 1;
      status = 'saved';
      message = 'A Streak Saver protected your streak.';
    } else {
      streak = 0;
      status = 'missed';
    }
  }

  const history =
    total > 0
      ? [
          ...state.history,
          {
            dayNumber: state.dayNumber,
            dateKey: state.studyDateKey,
            status,
          },
        ]
      : state.history;

  const nextTasks: Task[] = [];
  for (const t of state.tasks) {
    if (t.done) {
      if (t.type === 'daily') {
        nextTasks.push({ ...t, done: false, pendingDays: 0 });
      }
    } else {
      nextTasks.push({ ...t, pendingDays: (t.pendingDays || 0) + 1 });
    }
  }

  // Sort unfinished carried-over tasks to the top
  nextTasks.sort((a, b) => (b.pendingDays || 0) - (a.pendingDays || 0));

  return {
    changed: true,
    message,
    nextState: {
      ...state,
      streak,
      fullDaysCount,
      streakSavers,
      history,
      tasks: nextTasks,
      dayNumber: state.dayNumber + 1,
      studyDateKey: todayKey,
      todayAwarded: false,
    },
  };
}

export interface AwardResult {
  nextState: AppState;
  awarded: boolean;
  message?: string;
}

export function applyCompletionAwardIfNeeded(state: AppState): AwardResult {
  const total = state.tasks.length;
  const doneCount = state.tasks.filter((t) => t.done).length;

  if (total > 0 && doneCount === total && !state.todayAwarded) {
    const streak = state.streak + 1;
    const fullDaysCount = state.fullDaysCount + 1;
    const earnedSaver = fullDaysCount % 14 === 0;
    const streakSavers = state.streakSavers + (earnedSaver ? 1 : 0);

    return {
      awarded: true,
      message: earnedSaver
        ? '14 full days done! You earned a Streak Saver.'
        : 'All tasks done for today!',
      nextState: {
        ...state,
        todayAwarded: true,
        streak,
        fullDaysCount,
        streakSavers,
      },
    };
  }

  return { nextState: state, awarded: false };
}
